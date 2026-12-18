import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        // La sesión se guarda en el navegador y se renueva sola
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedClient;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export interface EdgeFunctionResult<T> {
  data: T | null;
  error: string | null;
  /** Código de error devuelto por la función (p. ej. NAME_TAKEN, UNAUTHENTICATED). */
  code: string | null;
  status: number | null;
}

/**
 * Llama a una Edge Function. Si hay sesión, supabase-js añade el JWT del usuario
 * en la cabecera Authorization automáticamente.
 */
export async function invokeEdgeFunction<TResponse, TBody extends object = Record<string, unknown>>(
  functionName: string,
  body: TBody
): Promise<EdgeFunctionResult<TResponse>> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      data: null,
      error: 'Supabase no está configurado todavía. Añade VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local.',
      code: 'NOT_CONFIGURED',
      status: null,
    };
  }

  const { data, error } = await client.functions.invoke<TResponse>(functionName, {
    body: body as Record<string, unknown>,
  });

  if (error) {
    // Las Edge Functions devuelven { error, code } con estado 4xx/5xx; supabase-js lo
    // envuelve en un FunctionsHttpError con la Response original en `context`.
    let serverMessage: string | null = null;
    let code: string | null = null;
    let status: number | null = null;
    const context = (error as { context?: unknown }).context;
    if (context instanceof Response) {
      status = context.status;
      try {
        const payload = (await context.clone().json()) as { error?: unknown; code?: unknown };
        if (typeof payload?.error === 'string') serverMessage = payload.error;
        if (typeof payload?.code === 'string') code = payload.code;
      } catch {
        // Cuerpo no JSON: usar el mensaje genérico
      }
    }
    return {
      data: null,
      error: serverMessage || error.message || `Error al ejecutar ${functionName}.`,
      code,
      status,
    };
  }

  return { data, error: null, code: null, status: 200 };
}
