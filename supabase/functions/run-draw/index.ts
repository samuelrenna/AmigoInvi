import { generateDrawAssignments } from '../_shared/drawAlgorithm.ts';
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

    if (!group) {
      return jsonResponse({ error: 'Grupo no encontrado.' }, 404);
    }

    if (group.status === 'DRAWN') {
      return jsonResponse({ error: 'El sorteo ya se realizó anteriormente.' }, 409);
    }

    if (group.status !== 'CLOSED') {
      return jsonResponse({ error: 'El grupo debe estar CLOSED para realizar el sorteo.' }, 409);
    }

    const { data: participants } = await supabase
      .from('participants')
      .select('id')
      .eq('group_id', group.id);

    const ids = (participants ?? []).map((p) => p.id);
    if (ids.length < 3) {
      return jsonResponse({ error: 'Se necesitan al menos 3 participantes.' }, 409);
    }

    const pairs = generateDrawAssignments(ids);

    // Transición atómica condicional de CLOSED a DRAWN para evitar condiciones de carrera
    const { data: lockedGroup } = await supabase
      .from('groups')
      .update({ status: 'DRAWN', drawn_at: new Date().toISOString() })
      .eq('id', group.id)
      .eq('status', 'CLOSED')
      .select('id')
      .maybeSingle();

    if (!lockedGroup) {
      return jsonResponse({ error: 'El sorteo ya fue iniciado o completado.' }, 409);
    }

    const rows = pairs.map((pair) => ({
      group_id: group.id,
      giver_id: pair.giverId,
      receiver_id: pair.receiverId,
    }));

    const { error: assignError } = await supabase.from('assignments').insert(rows);
    if (assignError) {
      await supabase.from('groups').update({ status: 'CLOSED', drawn_at: null }).eq('id', group.id);
      return jsonResponse({ error: 'No se pudieron guardar las asignaciones.' }, 500);
    }

    return jsonResponse({ ok: true, participant_count: ids.length });
  } catch {
    return jsonResponse({ error: 'Error al ejecutar el sorteo.' }, 500);
  }
});
