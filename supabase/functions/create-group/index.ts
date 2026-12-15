import { corsHeaders, generateSecureToken, getServiceSupabaseClient, hashToken, jsonResponse } from '../_shared/tokenAuth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { name, description } = await req.json();
    if (!name || typeof name !== 'string' || !name.trim()) {
      return jsonResponse({ error: 'El nombre del grupo es obligatorio.' }, 400);
    }

    const supabase = getServiceSupabaseClient();
    const { data: group, error: groupError } = await supabase
      .from('groups')
      .insert({
        name: name.trim(),
        description: typeof description === 'string' && description.trim() ? description.trim() : null,
        status: 'OPEN',
      })
      .select('id, name')
      .single();

    if (groupError || !group) {
      return jsonResponse({ error: 'No se pudo crear el grupo.' }, 500);
    }

    const adminToken = generateSecureToken(32);
    const inviteToken = generateSecureToken(24);
    const [adminHash, inviteHash] = await Promise.all([hashToken(adminToken), hashToken(inviteToken)]);

    const { error: tokenError } = await supabase.from('access_tokens').insert([
      { group_id: group.id, token_hash: adminHash, role: 'ADMIN' },
      { group_id: group.id, token_hash: inviteHash, role: 'INVITE' },
    ]);

    if (tokenError) {
      return jsonResponse({ error: 'Error al generar los tokens de acceso.' }, 500);
    }

    const origin = req.headers.get('origin') || '';
    const inviteUrl = `${origin}/join/${inviteToken}`;

    return jsonResponse({
      group_id: group.id,
      group_name: group.name,
      invite_url: inviteUrl,
      admin_token: adminToken,
    });
  } catch {
    return jsonResponse({ error: 'Error interno al crear el grupo.' }, 500);
  }
});
