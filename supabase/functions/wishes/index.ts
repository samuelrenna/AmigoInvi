// Lista de deseos propia dentro de un sorteo (máximo 5, solo con inscripciones abiertas).
import { HttpError, jsonResponse, optionalText, requireText, requireUuid, serve } from '../_shared/common.ts';
import { requireUser } from '../_shared/auth.ts';
import { getMembership, loadGroup, requireStatus } from '../_shared/groups.ts';

function validateUrl(value: unknown): string | null {
  const raw = optionalText(value, 'El enlace', 500);
  if (!raw) return null;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new HttpError(400, 'La URL debe empezar por http:// o https://.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new HttpError(400, 'La URL debe empezar por http:// o https://.');
  }
  return raw;
}

serve(async (req, body, supabase) => {
  const user = await requireUser(req, supabase);
  const groupId = requireUuid(body.group_id, 'group_id');
  const group = await loadGroup(supabase, groupId);
  const me = await getMembership(supabase, groupId, user.id);
  if (!me) {
    if (group.owner_id === user.id) {
      throw new HttpError(403, 'No participas en este sorteo, así que no tienes lista de deseos.', 'NOT_MEMBER');
    }
    throw new HttpError(404, 'Sorteo no encontrado.', 'NOT_FOUND');
  }

  switch (body.action) {
    case 'create': {
      requireStatus(group, ['OPEN'], 'No se pueden añadir deseos con las inscripciones cerradas.');
      const wish = (body.wish ?? {}) as Record<string, unknown>;
      const title = requireText(wish.title, 'El título del deseo', 120);
      const description = optionalText(wish.description, 'La descripción', 250);
      const url = validateUrl(wish.url);

      const { error } = await supabase.from('wishes').insert({ participant_id: me.id, title, description, url });
      if (error) {
        if (error.message.includes('MAX_WISHES_REACHED')) {
          throw new HttpError(409, 'Ya tienes 5 deseos, que es el máximo.', 'MAX_WISHES');
        }
        throw error;
      }
      break;
    }

    case 'delete': {
      requireStatus(group, ['OPEN'], 'No se pueden borrar deseos con las inscripciones cerradas.');
      const wishId = requireUuid(body.wish_id, 'wish_id');
      const { error } = await supabase.from('wishes').delete().eq('id', wishId).eq('participant_id', me.id);
      if (error) throw error;
      break;
    }

    default:
      throw new HttpError(400, 'Acción no válida.');
  }

  const { data: wishes, error: listError } = await supabase
    .from('wishes')
    .select('id, title, description, url, created_at')
    .eq('participant_id', me.id)
    .order('created_at', { ascending: true });
  if (listError) throw listError;

  return jsonResponse({ wishes: wishes ?? [] });
});
