import { corsHeaders, getServiceSupabaseClient, jsonResponse, validateToken } from '../_shared/tokenAuth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { admin_token } = await req.json();
    const supabase = getServiceSupabaseClient();
    const tokenRec = await validateToken(supabase, admin_token, 'ADMIN');
    if (!tokenRec) {
      return jsonResponse({ error: 'Token administrativo no válido.' }, 401);
    }

    const { data: group } = await supabase
      .from('groups')
      .select('id, status')
      .eq('id', tokenRec.group_id)
      .single();

    if (!group || group.status !== 'OPEN') {
      return jsonResponse({ error: 'Solo se pueden cerrar grupos en estado OPEN.' }, 409);
    }

    const { count } = await supabase
      .from('participants')
      .select('id', { count: 'exact', head: true })
      .eq('group_id', group.id);

    if (!count || count < 3) {
      return jsonResponse({ error: 'Se necesitan al menos 3 participantes para cerrar.' }, 409);
    }

    const { error: updError } = await supabase
      .from('groups')
      .update({ status: 'CLOSED', closed_at: new Date().toISOString() })
      .eq('id', group.id)
      .eq('status', 'OPEN');

    if (updError) {
      return jsonResponse({ error: 'No se pudo cerrar el grupo.' }, 500);
    }

    return jsonResponse({ ok: true });
  } catch {
    return jsonResponse({ error: 'Error al cerrar las inscripciones.' }, 500);
  }
});
