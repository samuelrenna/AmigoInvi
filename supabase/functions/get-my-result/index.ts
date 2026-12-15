import { corsHeaders, getServiceSupabaseClient, jsonResponse, validateToken } from '../_shared/tokenAuth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { participant_token } = await req.json();
    const supabase = getServiceSupabaseClient();
    const tokenRec = await validateToken(supabase, participant_token, 'PARTICIPANT');
    if (!tokenRec || !tokenRec.participant_id) {
      return jsonResponse({ error: 'Token de participante no válido.' }, 401);
    }

    const { data: group } = await supabase
      .from('groups')
      .select('id, name, status')
      .eq('id', tokenRec.group_id)
      .single();

    if (!group) {
      return jsonResponse({ error: 'Grupo no encontrado.' }, 404);
    }

    if (group.status !== 'DRAWN') {
      return jsonResponse({
        group_name: group.name,
        status: group.status,
        receiver_name: null,
        receiver_wishes: [],
      });
    }

    const { data: assignment } = await supabase
      .from('assignments')
      .select('receiver_id')
      .eq('group_id', group.id)
      .eq('giver_id', tokenRec.participant_id)
      .single();

    if (!assignment) {
      return jsonResponse({ error: 'Asignación no encontrada.' }, 404);
    }

    const { data: receiver } = await supabase
      .from('participants')
      .select('display_name')
      .eq('id', assignment.receiver_id)
      .single();

    const { data: wishes } = await supabase
      .from('wishes')
      .select('id, title, description, url')
      .eq('participant_id', assignment.receiver_id)
      .order('created_at', { ascending: true });

    return jsonResponse({
      group_name: group.name,
      status: group.status,
      receiver_name: receiver?.display_name ?? null,
      receiver_wishes: wishes ?? [],
    });
  } catch {
    return jsonResponse({ error: 'Error al obtener el resultado.' }, 500);
  }
});
