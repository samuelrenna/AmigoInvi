import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { getSupabaseClient } from './supabase';

interface AuthResult {
  error: string | null;
}

interface AuthContextValue {
  session: Session | null;
  loading: boolean;
  displayName: string;
  email: string;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string, displayName: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Traduce los mensajes de Supabase Auth más habituales. */
function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email o contraseña incorrectos.';
  if (m.includes('already registered') || m.includes('already been registered')) {
    return 'Ya existe una cuenta con ese email. Inicia sesión.';
  }
  if (m.includes('email not confirmed')) return 'Tu email aún no está confirmado.';
  if (m.includes('password should be at least')) return 'La contraseña es demasiado corta (mínimo 8 caracteres).';
  if (m.includes('password should contain')) {
    return 'La contraseña debe tener al menos una minúscula, una mayúscula, un número y un símbolo.';
  }
  if (m.includes('weak') && m.includes('password')) return 'La contraseña es demasiado débil; usa una más larga.';
  if (m.includes('rate limit')) return 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.';
  if (m.includes('is invalid') && m.includes('email')) return 'Ese email no es válido.';
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = getSupabaseClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(client));

  useEffect(() => {
    if (!client) return;
    let active = true;
    client.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [client]);

  const value = useMemo<AuthContextValue>(() => {
    const user = session?.user;
    const metaName = typeof user?.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : '';
    return {
      session,
      loading,
      displayName: metaName || user?.email?.split('@')[0] || '',
      email: user?.email ?? '',
      async signIn(email, password) {
        if (!client) return { error: 'Supabase no está configurado.' };
        const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
        return { error: error ? translateAuthError(error.message) : null };
      },
      async signUp(email, password, displayName) {
        if (!client) return { error: 'Supabase no está configurado.' };
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim().replace(/\s+/g, ' ') } },
        });
        if (error) return { error: translateAuthError(error.message) };
        if (!data.session) {
          // Ocurre si en Supabase está activada la confirmación de email
          return {
            error:
              'Cuenta creada, pero Supabase exige confirmar el email antes de entrar. El organizador de la web debe desactivar "Confirm email" en Supabase.',
          };
        }
        return { error: null };
      },
      async signOut() {
        if (client) await client.auth.signOut();
      },
    };
  }, [client, session, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}

/** Ruta solo para usuarios con sesión: si no la hay, envía a /login y vuelve después. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="text-center text-sm text-slate-500 py-12">Cargando…</p>;
  }
  if (!session) {
    const next = location.pathname + location.search;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  return <>{children}</>;
}
