import type { GroupStatus } from '../types/database';

const ADMIN_TOKEN_KEY = 'ai_admin_token';
const PARTICIPANT_TOKEN_KEY = 'ai_participant_token';

export function normalizeParticipantName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getStoredAdminToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento en contextos restringidos
  }
}

export function getStoredParticipantToken(): string | null {
  try {
    return sessionStorage.getItem(PARTICIPANT_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredParticipantToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(PARTICIPANT_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(PARTICIPANT_TOKEN_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento en contextos restringidos
  }
}

export function extractTokenFromHashOrQuery(paramName: string): string | null {
  const hash = window.location.hash;
  if (hash && hash.length > 1) {
    const hashParams = new URLSearchParams(hash.slice(1));
    const fromHash = hashParams.get(paramName);
    if (fromHash) return fromHash;
  }
  const searchParams = new URLSearchParams(window.location.search);
  return searchParams.get(paramName);
}

export function clearSensitiveUrlFragment(): void {
  if (window.location.hash) {
    const cleanUrl = window.location.pathname + window.location.search;
    window.history.replaceState(null, '', cleanUrl);
  }
}

export function formatStatusLabel(status: GroupStatus): string {
  switch (status) {
    case 'OPEN':
      return 'Abierto';
    case 'CLOSED':
      return 'Inscripciones cerradas';
    case 'DRAWN':
      return 'Sorteo realizado';
    case 'CANCELLED':
      return 'Cancelado';
  }
}

export function formatStatusBadgeClasses(status: GroupStatus): string {
  switch (status) {
    case 'OPEN':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'CLOSED':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'DRAWN':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'CANCELLED':
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}
