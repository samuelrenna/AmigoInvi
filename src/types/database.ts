export type GroupStatus = 'OPEN' | 'CLOSED' | 'DRAWN' | 'CANCELLED';

export type TokenRole = 'ADMIN' | 'INVITE' | 'PARTICIPANT';

export interface Group {
  id: string;
  name: string;
  description: string | null;
  status: GroupStatus;
  created_at: string;
  closed_at: string | null;
  drawn_at: string | null;
  cancelled_at: string | null;
}

export interface Participant {
  id: string;
  group_id: string;
  display_name: string;
  normalized_name: string;
  created_at: string;
}

export interface Wish {
  id: string;
  participant_id: string;
  title: string;
  description: string | null;
  url: string | null;
  created_at: string;
  updated_at: string;
}

export interface WishInput {
  title: string;
  description?: string | null;
  url?: string | null;
}

export interface AdminDashboardData {
  group_id: string;
  group_name: string;
  group_description: string | null;
  status: GroupStatus;
  participant_count: number;
  participants: Array<{
    id: string;
    display_name: string;
    wish_count: number;
    created_at: string;
  }>;
  can_close: boolean;
  can_draw: boolean;
}

export interface DrawResultData {
  group_name: string;
  status: GroupStatus;
  receiver_name: string | null;
  receiver_wishes: Array<{
    id: string;
    title: string;
    description: string | null;
    url: string | null;
  }>;
}

export interface ParticipantSessionData {
  participant_id: string;
  display_name: string;
  group: {
    id: string;
    name: string;
    description: string | null;
    status: GroupStatus;
  };
  wishes: Wish[];
}
