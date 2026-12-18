import { HttpError, type SupabaseClient } from './common.ts';

export interface AuthUser {
  id: string;
  email: string | null;
}

function bearerToken(req: Request): string | null {
  const header = req.headers.get('Authorization') ?? '';
  const match = header.match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}

/**
 * Devuelve el usuario de la sesión, o null si no hay sesión válida.
 * Sin sesión, supabase-js envía la clave pública (no es un JWT de usuario) y getUser falla.
 */
export async function getOptionalUser(req: Request, supabase: SupabaseClient): Promise<AuthUser | null> {
  const jwt = bearerToken(req);
  if (!jwt) return null;
  const { data, error } = await supabase.auth.getUser(jwt);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}

export async function requireUser(req: Request, supabase: SupabaseClient): Promise<AuthUser> {
  const user = await getOptionalUser(req, supabase);
  if (!user) {
    throw new HttpError(401, 'Debes iniciar sesión para continuar.', 'UNAUTHENTICATED');
  }
  return user;
}

export async function getProfileName(supabase: SupabaseClient, userId: string): Promise<string> {
  const { data } = await supabase.from('profiles').select('display_name').eq('id', userId).maybeSingle();
  return data?.display_name ?? 'Usuario';
}
