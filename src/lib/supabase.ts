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
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return cachedClient;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export async function invokeEdgeFunction<TResponse, TBody = Record<string, unknown>>(
  functionName: string,
  body: TBody
): Promise<{ data: TResponse | null; error: string | null }> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      data: null,
      error:
        'Supabase no está configurado todavía. Añade VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local.',
    };
  }

  const { data, error } = await client.functions.invoke<TResponse>(functionName, {
    body: body as Record<string, unknown>,
  });

  if (error) {
    // Las Edge Functions devuelven { error: '...' } con estado 4xx/5xx; supabase-js lo
    // envuelve en un FunctionsHttpError con la Response original en `context`.
    let serverMessage: string | null = null;
    const context = (error as { context?: unknown }).context;
    if (context instanceof Response) {
      try {
        const payload = (await context.clone().json()) as { error?: unknown };
        if (typeof payload?.error === 'string') serverMessage = payload.error;
      } catch {
        // Cuerpo no JSON: usar el mensaje genérico
      }
    }
    return {
      data: null,
      error: serverMessage || error.message || `Error al ejecutar ${functionName}.`,
    };
  }

  return { data, error: null };
}
