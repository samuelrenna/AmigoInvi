// Gestión del sorteo: solo el organizador (owner_id). Nunca devuelve asignaciones.
import { generateDrawAssignments } from '../_shared/drawAlgorithm.ts';
import { generateSecureToken, HttpError, jsonResponse, optionalText, requireText, requireUuid, serve } from '../_shared/common.ts';
import { requireUser } from '../_shared/auth.ts';
import { countParticipants, loadOwnedGroup, MIN_PARTICIPANTS, requireStatus } from '../_shared/groups.ts';

serve(async (req, body, supabase) => {
  const user = await requireUser(req, supabase);
  const groupId = requireUuid(body.group_id, 'group_id');
  const group = await loadOwnedGroup(supabase, groupId, user.id);
  const now = new Date().toISOString();

  switch (body.action) {
    case 'update': {
      requireStatus(group, ['OPEN', 'CLOSED'], 'Solo se puede editar un sorteo que no se ha realizado ni cancelado.');
      const name = requireText(body.name, 'El nombre del sorteo', 120);
      const description = optionalText(body.description, 'La descripción', 500);
      const { error } = await supabase.from('groups').update({ name, description }).eq('id', groupId);
      if (error) throw error;
      return jsonResponse({ ok: true });
    }

    case 'remove_participant': {
      requireStatus(group, ['OPEN'], 'Solo se pueden quitar participantes con las inscripciones abiertas.');
      const participantId = requireUuid(body.participant_id, 'participant_id');
      const { data, error } = await supabase
        .from('participants')
        .delete()
        .eq('id', participantId)
        .eq('group_id', groupId)
        .select('id');
      if (error) throw error;
      if (!data || data.length === 0) throw new HttpError(404, 'Ese participante no está en el sorteo.');
      return jsonResponse({ ok: true });
    }

    case 'close': {
      requireStatus(group, ['OPEN'], 'Solo se pueden cerrar sorteos con las inscripciones abiertas.');
      const count = await countParticipants(supabase, groupId);
      if (count < MIN_PARTICIPANTS) {
        throw new HttpError(409, `Se necesitan al menos ${MIN_PARTICIPANTS} participantes para cerrar.`);
      }
      const { error } = await supabase
        .from('groups')
        .update({ status: 'CLOSED', closed_at: now })
        .eq('id', groupId)
        .eq('status', 'OPEN');
      if (error) throw error;
      return jsonResponse({ ok: true });
    }

    case 'reopen': {
      requireStatus(group, ['CLOSED'], 'Solo se pueden reabrir sorteos cerrados que aún no se han realizado.');
      const { error } = await supabase
        .from('groups')
        .update({ status: 'OPEN', closed_at: null })
        .eq('id', groupId)
        .eq('status', 'CLOSED');
      if (error) throw error;
      return jsonResponse({ ok: true });
    }

    case 'cancel': {
      requireStatus(group, ['OPEN', 'CLOSED'], 'Solo se puede cancelar un sorteo que aún no se ha realizado.');
      const { error } = await supabase
        .from('groups')
        .update({ status: 'CANCELLED', cancelled_at: now })
        .eq('id', groupId)
        .in('status', ['OPEN', 'CLOSED']);
      if (error) throw error;
      return jsonResponse({ ok: true });
    }

    case 'delete': {
      // Borra en cascada participantes, deseos y asignaciones
      const { error } = await supabase.from('groups').delete().eq('id', groupId);
      if (error) throw error;
      return jsonResponse({ ok: true });
    }

    case 'regenerate_invite': {
      requireStatus(group, ['OPEN', 'CLOSED'], 'Este sorteo ya no admite invitaciones.');
      const inviteToken = generateSecureToken(24);
      const { error } = await supabase.from('groups').update({ invite_token: inviteToken }).eq('id', groupId);
      if (error) throw error;
      return jsonResponse({ ok: true, invite_token: inviteToken });
    }

    case 'draw': {
      if (group.status === 'DRAWN') throw new HttpError(409, 'El sorteo ya se realizó.');
      requireStatus(group, ['CLOSED'], 'Cierra las inscripciones antes de realizar el sorteo.');

      const { data: participants, error: pError } = await supabase
        .from('participants')
        .select('id')
        .eq('group_id', groupId);
      if (pError) throw pError;
      const ids = (participants ?? []).map((p) => p.id as string);
      if (ids.length < MIN_PARTICIPANTS) {
        throw new HttpError(409, `Se necesitan al menos ${MIN_PARTICIPANTS} participantes.`);
      }

      const pairs = generateDrawAssignments(ids);

      // Transición condicional CLOSED → DRAWN: evita sorteos dobles si se pulsa dos veces
      const { data: locked, error: lockError } = await supabase
        .from('groups')
        .update({ status: 'DRAWN', drawn_at: now })
        .eq('id', groupId)
        .eq('status', 'CLOSED')
        .select('id')
        .maybeSingle();
      if (lockError) throw lockError;
      if (!locked) throw new HttpError(409, 'El sorteo ya fue iniciado o completado.');

      const { error: assignError } = await supabase.from('assignments').insert(
        pairs.map((pair) => ({ group_id: groupId, giver_id: pair.giverId, receiver_id: pair.receiverId }))
      );
      if (assignError) {
        await supabase.from('groups').update({ status: 'CLOSED', drawn_at: null }).eq('id', groupId);
        throw assignError;
      }

      return jsonResponse({ ok: true, participant_count: ids.length });
    }

    default:
      throw new HttpError(400, 'Acción no válida.');
  }
});
