import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Gift, LayoutList, LogOut, Plus, UserRound } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { pathname } = useLocation();
  const { session, displayName, signOut } = useAuth();
  const configured = isSupabaseConfigured();

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
      active ? 'bg-rose-50 text-rose-700' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  async function handleSignOut() {
    await signOut();
    // Recarga completa: limpia cualquier estado de la sesión anterior
    window.location.replace('/');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <Link to={session ? '/dashboard' : '/'} className="flex items-center gap-2.5 text-slate-900 font-bold text-lg">
            <span className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-xs">
              <Gift className="w-5 h-5" />
            </span>
            <span className="hidden sm:inline">Amigo Invisible</span>
          </Link>

          <nav className="flex items-center gap-1" aria-label="Navegación principal">
            {session ? (
              <>
                <Link to="/dashboard" className={navLinkClass(pathname === '/dashboard' || pathname.startsWith('/groups/'))}>
                  <LayoutList className="w-4 h-4" />
                  <span className="hidden sm:inline">Mis sorteos</span>
                </Link>
                <Link to="/create" className={navLinkClass(pathname === '/create')}>
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Crear</span>
                </Link>
                <span
                  className="hidden md:inline-flex items-center gap-1.5 px-2 text-xs text-slate-500 max-w-[10rem] truncate"
                  title={displayName}
                >
                  <UserRound className="w-4 h-4 shrink-0" />
                  {displayName}
                </span>
                <button type="button" onClick={handleSignOut} className={navLinkClass(false)} aria-label="Cerrar sesión">
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Salir</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={navLinkClass(pathname === '/login')}>
                  Entrar
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-rose-600 text-white hover:bg-rose-700"
                >
                  Crear cuenta
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {!configured && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs sm:text-sm text-amber-900">
          Modo previo sin backend conectado: configura <code className="font-mono font-semibold">.env.local</code> para
          usar Supabase.
        </div>
      )}

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-6 px-4 mt-12">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>Amigo Invisible — Sorteos privados entre amigos, familia o equipo.</p>
          <Link to="/group-status" className="hover:text-slate-800 underline underline-offset-4">
            Cómo funciona y privacidad
          </Link>
        </div>
      </footer>
    </div>
  );
}
