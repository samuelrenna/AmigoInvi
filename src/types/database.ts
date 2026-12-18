export type GroupStatus = 'OPEN' | 'CLOSED' | 'DRAWN' | 'CANCELLED';

export interface Wish {
  id: string;
  title: string;
  description: string | null;
  url: string | null;
  created_at?: string;
}

export interface WishInput {
  title: string;
  description?: string;
  url?: string;
}

/** Sorteo en la lista "Mis sorteos" (función groups, acción list_mine). */
export interface GroupSummary {
  id: string;
  name: string;
  description: string | null;
  status: GroupStatus;
  created_at: string;
  drawn_at: string | null;
  is_owner: boolean;
  is_participant: boolean;
  owner_name: string;
  participant_count: number;
}

export interface GroupParticipant {
  id: string;
  display_name: string;
  is_me: boolean;
  is_owner: boolean;
  wish_count: number;
}

export interface GroupAdminInfo {
  invite_token: string;
  can_edit: boolean;
  can_remove_participants: boolean;
  can_close: boolean;
  can_reopen: boolean;
  can_draw: boolean;
  can_cancel: boolean;
  can_regenerate_invite: boolean;
}

/** Detalle de un sorteo (función groups, acción get). Nunca incluye asignaciones ajenas. */
export interface GroupDetail {
  group: {
    id: string;
    name: string;
    description: string | null;
    status: GroupStatus;
    created_at: string;
    closed_at: string | null;
    drawn_at: string | null;
    cancelled_at: string | null;
  };
  owner_name: string;
  is_owner: boolean;
  participant_count: number;
  min_participants: number;
  participants: GroupParticipant[];
  me: { participant_id: string; display_name: string; wishes: Wish[] } | null;
  result: { receiver_name: string; receiver_wishes: Wish[] } | null;
  admin: GroupAdminInfo | null;
}

/** Vista previa de una invitación (función invites, acción preview). */
export interface InvitePreview {
  group_name: string;
  group_description: string | null;
  owner_name: string;
  status: GroupStatus;
  participant_count: number;
  is_member: boolean;
  is_owner: boolean;
  group_id: string | null;
}
