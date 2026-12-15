import { corsHeaders, generateSecureToken, getServiceSupabaseClient, hashToken, jsonResponse, validateToken } from '../_shared/tokenAuth.ts';

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { invite_token, display_name } = await req.json();
    if (!display_name || typeof display_name !== 'string' || !display_name.trim()) {
      return jsonResponse({ error: 'El nombre es obligatorio.' }, 400);
    }

    const supabase = getServiceSupabaseClient();
    const tokenRec = await validateToken(supabase, invite_token, 'INVITE');
    if (!tokenRec) {
      return jsonResponse({ error: 'Enlace de invitación no válido.' }, 401);
    }

    const { data: group } = await supabase
      .from('groups')
      .select('id, name, status')
      .eq('id', tokenRec.group_id)
      .single();

    if (!group || group.status !== 'OPEN') {
      return jsonResponse({ error: 'Las inscripciones en este grupo no están abiertas.' }, 409);
    }

    const cleanName = display_name.trim().replace(/\s+/g, ' ');
    const normalizedName = normalizeName(cleanName);

    const { data: participant, error: pError } = await supabase
      .from('participants')
      .insert({
        group_id: group.id,
        display_name: cleanName,
        normalized_name: normalizedName,
      })
      .select('id, display_name')
      .single();

    if (pError || !participant) {
      return jsonResponse({ error: 'Ya existe un participante con ese nombre en el grupo.' }, 409);
    }

    const participantToken = generateSecureToken(32);
    const participantHash = await hashToken(participantToken);

    await supabase.from('access_tokens').insert({
      group_id: group.id,
      participant_id: participant.id,
      token_hash: participantHash,
      role: 'PARTICIPANT',
    });

    const origin = req.headers.get('origin') || '';
    const privateAccessUrl = `${origin}/my-result#participant_token=${participantToken}`;

    return jsonResponse({
      group_name: group.name,
      participant_id: participant.id,
      display_name: participant.display_name,
      participant_token: participantToken,
      private_access_url: privateAccessUrl,
    });
  } catch {
    return jsonResponse({ error: 'Error interno al unirse al grupo.' }, 500);
  }
});
