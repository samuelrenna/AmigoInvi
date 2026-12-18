import type { GroupStatus } from '../types/database';

const PENDING_INVITE_KEY = 'ai_pending_invite';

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

/**
 * Devuelve una ruta interna segura para redirigir tras iniciar sesión.
 * Evita redirecciones a otros dominios (p. ej. ?next=//sitio-malicioso.com).
 */
export function safeNextPath(next: string | null | undefined, fallback = '/dashboard'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  return next;
}

/** Invitación abierta antes de tener sesión: se recupera al terminar el registro. */
export function getPendingInvite(): string | null {
  try {
    return sessionStorage.getItem(PENDING_INVITE_KEY);
  } catch {
    return null;
  }
}

export function setPendingInvite(inviteToken: string | null): void {
  try {
    if (inviteToken) sessionStorage.setItem(PENDING_INVITE_KEY, inviteToken);
    else sessionStorage.removeItem(PENDING_INVITE_KEY);
  } catch {
    // Ignorar errores de almacenamiento en contextos restringidos
  }
}

export function buildInviteUrl(inviteToken: string): string {
  return `${window.location.origin}/join/${inviteToken}`;
}

export function formatStatusLabel(status: GroupStatus): string {
  switch (status) {
    case 'OPEN':
      return 'Inscripciones abiertas';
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
