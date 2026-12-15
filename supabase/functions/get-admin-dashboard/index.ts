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
      .select('id, name, description, status')
      .eq('id', tokenRec.group_id)
      .single();

    if (!group) {
      return jsonResponse({ error: 'Grupo no encontrado.' }, 404);
    }

    const { data: participants } = await supabase
      .from('participants')
      .select('id, display_name, created_at')
      .eq('group_id', group.id)
      .order('created_at', { ascending: true });

    const participantIds = (participants ?? []).map((p) => p.id);
    const wishCounts = new Map<string, number>();

    if (participantIds.length > 0) {
      const { data: wishes } = await supabase
        .from('wishes')
        .select('participant_id')
        .in('participant_id', participantIds);
      for (const w of wishes ?? []) {
        wishCounts.set(w.participant_id, (wishCounts.get(w.participant_id) ?? 0) + 1);
      }
    }

    const count = (participants ?? []).length;

    return jsonResponse({
      group_id: group.id,
      group_name: group.name,
      group_description: group.description,
      status: group.status,
      participant_count: count,
      participants: (participants ?? []).map((p) => ({
        id: p.id,
        display_name: p.display_name,
        wish_count: wishCounts.get(p.id) ?? 0,
        created_at: p.created_at,
      })),
      can_close: group.status === 'OPEN' && count >= 3,
      can_draw: group.status === 'CLOSED' && count >= 3,
    });
  } catch {
    return jsonResponse({ error: 'Error al consultar el panel administrativo.' }, 500);
  }
});
