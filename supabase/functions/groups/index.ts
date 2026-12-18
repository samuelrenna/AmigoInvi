// Sorteos del usuario con sesión: crear, listar los míos y ver el detalle de uno.
import { generateSecureToken, HttpError, jsonResponse, normalizeName, optionalText, requireText, requireUuid, serve } from '../_shared/common.ts';
import { getProfileName, requireUser } from '../_shared/auth.ts';
import {
  getMembership,
  type GroupRow,
  insertParticipant,
  loadGroup,
  MIN_PARTICIPANTS,
  type ParticipantRow,
} from '../_shared/groups.ts';

serve(async (req, body, supabase) => {
  const user = await requireUser(req, supabase);

  switch (body.action) {
    case 'create': {
      const name = requireText(body.name, 'El nombre del sorteo', 120);
      const description = optionalText(body.description, 'La descripción', 500);
      const participate = body.participate !== false;

      const { data: group, error } = await supabase
        .from('groups')
        .insert({ owner_id: user.id, name, description, status: 'OPEN', invite_token: generateSecureToken(24) })
        .select('id')
        .single();
      if (error || !group) throw error ?? new Error('No se pudo crear el sorteo');

      if (participate) {
        const displayName = await getProfileName(supabase, user.id);
        try {
          await insertParticipant(supabase, group.id, user.id, displayName, normalizeName(displayName));
        } catch (err) {
          await supabase.from('groups').delete().eq('id', group.id);
          throw err;
        }
      }

      return jsonResponse({ group_id: group.id });
    }

    case 'list_mine': {
      const { data: memberships, error: mError } = await supabase
        .from('participants')
        .select('group_id')
        .eq('user_id', user.id);
      if (mError) throw mError;
      const memberOf = new Set((memberships ?? []).map((m) => m.group_id as string));

      const { data: owned, error: oError } = await supabase.from('groups').select('id').eq('owner_id', user.id);
      if (oError) throw oError;
      const ownedIds = new Set((owned ?? []).map((g) => g.id as string));

      const ids = [...new Set([...memberOf, ...ownedIds])];
      if (ids.length === 0) return jsonResponse({ groups: [] });

      const { data: groups, error: gError } = await supabase
        .from('groups')
        .select('id, owner_id, name, description, status, created_at, drawn_at')
        .in('id', ids)
        .order('created_at', { ascending: false });
      if (gError) throw gError;

      const { data: allParticipants, error: pError } = await supabase
        .from('participants')
        .select('group_id')
        .in('group_id', ids);
      if (pError) throw pError;
      const counts = new Map<string, number>();
      for (const p of allParticipants ?? []) counts.set(p.group_id, (counts.get(p.group_id) ?? 0) + 1);

      const ownerIds = [...new Set((groups ?? []).map((g) => g.owner_id as string))];
      const { data: owners } = await supabase.from('profiles').select('id, display_name').in('id', ownerIds);
      const ownerNames = new Map((owners ?? []).map((o) => [o.id as string, o.display_name as string]));

      return jsonResponse({
        groups: (groups ?? []).map((g) => ({
          id: g.id,
          name: g.name,
          description: g.description,
          status: g.status,
          created_at: g.created_at,
          drawn_at: g.drawn_at,
          is_owner: g.owner_id === user.id,
          is_participant: memberOf.has(g.id),
          owner_name: ownerNames.get(g.owner_id) ?? 'Usuario',
          participant_count: counts.get(g.id) ?? 0,
        })),
      });
    }

    case 'get': {
      const groupId = requireUuid(body.group_id, 'group_id');
      const group: GroupRow = await loadGroup(supabase, groupId);
      const isOwner = group.owner_id === user.id;
      const me: ParticipantRow | null = await getMembership(supabase, groupId, user.id);
      // Quien no organiza ni participa no puede saber que el sorteo existe
      if (!isOwner && !me) throw new HttpError(404, 'Sorteo no encontrado.', 'NOT_FOUND');

      const { data: participants, error: pError } = await supabase
        .from('participants')
        .select('id, user_id, display_name, created_at')
        .eq('group_id', groupId)
        .order('created_at', { ascending: true });
      if (pError) throw pError;

      const participantIds = (participants ?? []).map((p) => p.id as string);
      const wishCounts = new Map<string, number>();
      if (participantIds.length > 0) {
        const { data: wishRows } = await supabase.from('wishes').select('participant_id').in('participant_id', participantIds);
        for (const w of wishRows ?? []) wishCounts.set(w.participant_id, (wishCounts.get(w.participant_id) ?? 0) + 1);
      }

      let myWishes: unknown[] = [];
      if (me) {
        const { data } = await supabase
          .from('wishes')
          .select('id, title, description, url, created_at')
          .eq('participant_id', me.id)
          .order('created_at', { ascending: true });
        myWishes = data ?? [];
      }

      // Resultado: solo el propio participante, y solo cuando ya se ha sorteado
      let result: { receiver_name: string; receiver_wishes: unknown[] } | null = null;
      if (me && group.status === 'DRAWN') {
        const { data: assignment } = await supabase
          .from('assignments')
          .select('receiver_id')
          .eq('group_id', groupId)
          .eq('giver_id', me.id)
          .maybeSingle();
        if (assignment) {
          const receiver = (participants ?? []).find((p) => p.id === assignment.receiver_id);
          const { data: receiverWishes } = await supabase
            .from('wishes')
            .select('id, title, description, url')
            .eq('participant_id', assignment.receiver_id)
            .order('created_at', { ascending: true });
          result = { receiver_name: receiver?.display_name ?? 'Participante', receiver_wishes: receiverWishes ?? [] };
        }
      }

      const participantCount = participantIds.length;
      const ownerName = await getProfileName(supabase, group.owner_id);

      return jsonResponse({
        group: {
          id: group.id,
          name: group.name,
          description: group.description,
          status: group.status,
          created_at: group.created_at,
          closed_at: group.closed_at,
          drawn_at: group.drawn_at,
          cancelled_at: group.cancelled_at,
        },
        owner_name: ownerName,
        is_owner: isOwner,
        participant_count: participantCount,
        min_participants: MIN_PARTICIPANTS,
        participants: (participants ?? []).map((p) => ({
          id: p.id,
          display_name: p.display_name,
          is_me: p.user_id === user.id,
          is_owner: p.user_id === group.owner_id,
          wish_count: wishCounts.get(p.id) ?? 0,
        })),
        me: me ? { participant_id: me.id, display_name: me.display_name, wishes: myWishes } : null,
        result,
        // Datos de gestión: solo para el organizador (nunca incluyen asignaciones)
        admin: isOwner
          ? {
              invite_token: group.invite_token,
              can_edit: group.status === 'OPEN' || group.status === 'CLOSED',
              can_remove_participants: group.status === 'OPEN',
              can_close: group.status === 'OPEN' && participantCount >= MIN_PARTICIPANTS,
              can_reopen: group.status === 'CLOSED',
              can_draw: group.status === 'CLOSED' && participantCount >= MIN_PARTICIPANTS,
              can_cancel: group.status === 'OPEN' || group.status === 'CLOSED',
              can_regenerate_invite: group.status === 'OPEN' || group.status === 'CLOSED',
            }
          : null,
      });
    }

    default:
      throw new HttpError(400, 'Acción no válida.');
  }
});
