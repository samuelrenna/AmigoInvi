// Enlace de invitación: vista previa (sin sesión) y unirse al sorteo (con sesión).
import { HttpError, jsonResponse, normalizeName, optionalText, requireInviteToken, serve } from '../_shared/common.ts';
import { getOptionalUser, getProfileName, requireUser } from '../_shared/auth.ts';
import { countParticipants, getMembership, type GroupRow, insertParticipant } from '../_shared/groups.ts';

async function loadGroupByInvite(
  supabase: Parameters<typeof getMembership>[0],
  inviteToken: string
): Promise<Pick<GroupRow, 'id' | 'owner_id' | 'name' | 'description' | 'status'>> {
  const { data, error } = await supabase
    .from('groups')
    .select('id, owner_id, name, description, status')
    .eq('invite_token', inviteToken)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new HttpError(404, 'Este enlace de invitación no es válido o el organizador lo ha cambiado.', 'INVALID_INVITE');
  }
  return data as Pick<GroupRow, 'id' | 'owner_id' | 'name' | 'description' | 'status'>;
}

serve(async (req, body, supabase) => {
  const inviteToken = requireInviteToken(body.invite_token);

  switch (body.action) {
    case 'preview': {
      const group = await loadGroupByInvite(supabase, inviteToken);
      const user = await getOptionalUser(req, supabase);
      const membership = user ? await getMembership(supabase, group.id, user.id) : null;
      const isOwner = Boolean(user && user.id === group.owner_id);

      return jsonResponse({
        group_name: group.name,
        group_description: group.description,
        owner_name: await getProfileName(supabase, group.owner_id),
        status: group.status,
        participant_count: await countParticipants(supabase, group.id),
        is_member: Boolean(membership),
        is_owner: isOwner,
        // El id solo se revela a quien ya puede abrir el sorteo
        group_id: membership || isOwner ? group.id : null,
      });
    }

    case 'join': {
      const user = await requireUser(req, supabase);
      const group = await loadGroupByInvite(supabase, inviteToken);

      const existing = await getMembership(supabase, group.id, user.id);
      if (existing) return jsonResponse({ group_id: group.id, already_member: true });

      if (group.status !== 'OPEN') {
        throw new HttpError(409, 'Las inscripciones de este sorteo están cerradas.', 'NOT_OPEN');
      }

      const requested = optionalText(body.display_name, 'El nombre visible', 60);
      const displayName = (requested ?? (await getProfileName(supabase, user.id))).replace(/\s+/g, ' ');
      await insertParticipant(supabase, group.id, user.id, displayName, normalizeName(displayName));

      return jsonResponse({ group_id: group.id, already_member: false });
    }

    default:
      throw new HttpError(400, 'Acción no válida.');
  }
});
