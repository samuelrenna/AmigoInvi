import { HttpError, type SupabaseClient } from './common.ts';

export type GroupStatus = 'OPEN' | 'CLOSED' | 'DRAWN' | 'CANCELLED';

export interface GroupRow {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  status: GroupStatus;
  invite_token: string;
  created_at: string;
  closed_at: string | null;
  drawn_at: string | null;
  cancelled_at: string | null;
}

export interface ParticipantRow {
  id: string;
  group_id: string;
  user_id: string;
  display_name: string;
  created_at: string;
}

export const GROUP_COLUMNS =
  'id, owner_id, name, description, status, invite_token, created_at, closed_at, drawn_at, cancelled_at';

export const MIN_PARTICIPANTS = 3;

/** Carga un sorteo; 404 si no existe. */
export async function loadGroup(supabase: SupabaseClient, groupId: string): Promise<GroupRow> {
  const { data, error } = await supabase.from('groups').select(GROUP_COLUMNS).eq('id', groupId).maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, 'Sorteo no encontrado.', 'NOT_FOUND');
  return data as GroupRow;
}

export async function getMembership(
  supabase: SupabaseClient,
  groupId: string,
  userId: string
): Promise<ParticipantRow | null> {
  const { data, error } = await supabase
    .from('participants')
    .select('id, group_id, user_id, display_name, created_at')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return (data as ParticipantRow | null) ?? null;
}

export async function countParticipants(supabase: SupabaseClient, groupId: string): Promise<number> {
  const { count, error } = await supabase
    .from('participants')
    .select('id', { count: 'exact', head: true })
    .eq('group_id', groupId);
  if (error) throw error;
  return count ?? 0;
}

/** Solo el organizador puede gestionar el sorteo. */
export async function loadOwnedGroup(supabase: SupabaseClient, groupId: string, userId: string): Promise<GroupRow> {
  const group = await loadGroup(supabase, groupId);
  if (group.owner_id !== userId) {
    // Si tampoco participa, respondemos 404 para no revelar que el sorteo existe.
    const membership = await getMembership(supabase, groupId, userId);
    if (!membership) throw new HttpError(404, 'Sorteo no encontrado.', 'NOT_FOUND');
    throw new HttpError(403, 'Solo el organizador puede hacer esto.', 'FORBIDDEN');
  }
  return group;
}

export function requireStatus(group: GroupRow, allowed: GroupStatus[], message: string): void {
  if (!allowed.includes(group.status)) throw new HttpError(409, message, 'INVALID_STATUS');
}

/** Inserta un participante; traduce los choques de unicidad a errores legibles. */
export async function insertParticipant(
  supabase: SupabaseClient,
  groupId: string,
  userId: string,
  displayName: string,
  normalizedName: string
): Promise<ParticipantRow> {
  const { data, error } = await supabase
    .from('participants')
    .insert({ group_id: groupId, user_id: userId, display_name: displayName, normalized_name: normalizedName })
    .select('id, group_id, user_id, display_name, created_at')
    .single();

  if (error) {
    if (error.code === '23505' && error.message.includes('participants_unique_user_per_group')) {
      throw new HttpError(409, 'Ya formas parte de este sorteo.', 'ALREADY_MEMBER');
    }
    if (error.code === '23505') {
      throw new HttpError(
        409,
        'Ya hay alguien con ese nombre en el sorteo. Elige otro nombre visible.',
        'NAME_TAKEN'
      );
    }
    if (error.code === '23514') {
      throw new HttpError(400, 'El nombre visible no es válido (máximo 60 caracteres).');
    }
    throw error;
  }
  return data as ParticipantRow;
}
