import { corsHeaders, getServiceSupabaseClient, jsonResponse, validateToken } from '../_shared/tokenAuth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { participant_token, action, wish, wish_id } = await req.json();
    const supabase = getServiceSupabaseClient();
    const tokenRec = await validateToken(supabase, participant_token, 'PARTICIPANT');
    if (!tokenRec || !tokenRec.participant_id) {
      return jsonResponse({ error: 'Token de participante no válido.' }, 401);
    }

    const { data: participant } = await supabase
      .from('participants')
      .select('id, display_name, group_id')
      .eq('id', tokenRec.participant_id)
      .single();

    const { data: group } = await supabase
      .from('groups')
      .select('id, name, description, status')
      .eq('id', tokenRec.group_id)
      .single();

    if (!participant || !group) {
      return jsonResponse({ error: 'Participante o grupo no encontrado.' }, 404);
    }

    if (action === 'create') {
      if (group.status !== 'OPEN') {
        return jsonResponse({ error: 'No se pueden añadir deseos tras cerrar el grupo.' }, 409);
      }
      if (!wish?.title || typeof wish.title !== 'string' || !wish.title.trim()) {
        return jsonResponse({ error: 'El título del deseo es obligatorio.' }, 400);
      }
      const rawUrl = typeof wish.url === 'string' ? wish.url.trim() : '';
      if (rawUrl) {
        let parsed: URL | null = null;
        try {
          parsed = new URL(rawUrl);
        } catch {
          parsed = null;
        }
        if (!parsed || (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')) {
          return jsonResponse({ error: 'La URL debe empezar por http:// o https://.' }, 400);
        }
      }
      const { error: insError } = await supabase.from('wishes').insert({
        participant_id: participant.id,
        title: wish.title.trim(),
        description: typeof wish.description === 'string' ? wish.description.trim() || null : null,
        url: rawUrl || null,
      });
      if (insError) {
        return jsonResponse({ error: 'Máximo de 5 deseos alcanzado o datos inválidos.' }, 409);
      }
    } else if (action === 'delete') {
      if (group.status !== 'OPEN') {
        return jsonResponse({ error: 'No se pueden eliminar deseos tras cerrar el grupo.' }, 409);
      }
      if (!wish_id) {
        return jsonResponse({ error: 'Falta wish_id.' }, 400);
      }
      await supabase
        .from('wishes')
        .delete()
        .eq('id', wish_id)
        .eq('participant_id', participant.id);
    }

    const { data: wishes } = await supabase
      .from('wishes')
      .select('id, participant_id, title, description, url, created_at, updated_at')
      .eq('participant_id', participant.id)
      .order('created_at', { ascending: true });

    return jsonResponse({
      participant_id: participant.id,
      display_name: participant.display_name,
      group,
      wishes: wishes ?? [],
    });
  } catch {
    return jsonResponse({ error: 'Error al gestionar los deseos.' }, 500);
  }
});
