import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export type { SupabaseClient };

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Error con código HTTP: se devuelve tal cual al cliente como { error, code }. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string
  ) {
    super(message);
  }
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function generateSecureToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getServiceSupabaseClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type JsonBody = Record<string, unknown>;

/**
 * Envuelve Deno.serve: CORS, solo POST, cuerpo JSON y conversión de errores.
 * Los errores inesperados se registran en el log y se devuelven como 500 genérico.
 */
export function serve(handler: (req: Request, body: JsonBody, supabase: SupabaseClient) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
    if (req.method !== 'POST') return jsonResponse({ error: 'Método no permitido.' }, 405);

    try {
      let body: unknown;
      try {
        body = await req.json();
      } catch {
        throw new HttpError(400, 'El cuerpo de la petición debe ser JSON.');
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new HttpError(400, 'El cuerpo de la petición debe ser un objeto JSON.');
      }
      return await handler(req, body as JsonBody, getServiceSupabaseClient());
    } catch (err) {
      if (err instanceof HttpError) {
        return jsonResponse({ error: err.message, ...(err.code ? { code: err.code } : {}) }, err.status);
      }
      console.error(err);
      return jsonResponse({ error: 'Error interno del servidor.' }, 500);
    }
  });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function requireUuid(value: unknown, label: string): string {
  if (typeof value !== 'string' || !UUID_RE.test(value)) {
    throw new HttpError(400, `Falta o no es válido: ${label}.`);
  }
  return value.toLowerCase();
}

/** Texto obligatorio, recortado y con espacios internos normalizados. */
export function requireText(value: unknown, label: string, maxLength: number): string {
  const text = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!text) throw new HttpError(400, `${label} es obligatorio.`);
  if (text.length > maxLength) throw new HttpError(400, `${label} no puede superar ${maxLength} caracteres.`);
  return text;
}

/** Texto opcional: devuelve null si viene vacío. */
export function optionalText(value: unknown, label: string, maxLength: number): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new HttpError(400, `${label} debe ser texto.`);
  const text = value.trim();
  if (!text) return null;
  if (text.length > maxLength) throw new HttpError(400, `${label} no puede superar ${maxLength} caracteres.`);
  return text;
}

export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
}

export function requireInviteToken(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{32,128}$/i.test(value.trim())) {
    throw new HttpError(400, 'El enlace de invitación no es válido.');
  }
  return value.trim().toLowerCase();
}
