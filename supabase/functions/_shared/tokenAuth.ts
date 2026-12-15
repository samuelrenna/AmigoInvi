import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export type TokenRole = 'ADMIN' | 'INVITE' | 'PARTICIPANT';

export interface ValidatedTokenRecord {
  id: string;
  group_id: string;
  participant_id: string | null;
  role: TokenRole;
  revoked_at: string | null;
  expires_at: string | null;
}

export function generateSecureToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashToken(rawToken: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(rawToken.trim());
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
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

export async function validateToken(
  supabase: SupabaseClient,
  rawToken: string | undefined | null,
  expectedRole?: TokenRole
): Promise<ValidatedTokenRecord | null> {
  if (!rawToken || typeof rawToken !== 'string' || rawToken.trim().length < 16) {
    return null;
  }

  const tokenHash = await hashToken(rawToken);
  const { data, error } = await supabase
    .from('access_tokens')
    .select('id, group_id, participant_id, role, revoked_at, expires_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  if (data.revoked_at) {
    return null;
  }

  if (data.expires_at && new Date(data.expires_at).getTime() <= Date.now()) {
    return null;
  }

  if (expectedRole && data.role !== expectedRole) {
    return null;
  }

  return data as ValidatedTokenRecord;
}

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
