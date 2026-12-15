import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Gift, ShieldCheck, Sparkles, ListChecks } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { pathname } = useLocation();
  const configured = isSupabaseConfigured();

  const navLinkClass = (path: string) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
      pathname === path
        ? 'bg-rose-50 text-rose-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 text-slate-900 font-bold text-lg">
            <span className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-xs">
              <Gift className="w-5 h-5" />
            </span>
            <span>Amigo Invisible</span>
          </Link>

          <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Navegación principal">
            <Link to="/my-wishes" className={navLinkClass('/my-wishes')}>
              <ListChecks className="w-4 h-4" />
              <span className="hidden sm:inline">Mis deseos</span>
            </Link>
            <Link to="/my-result" className={navLinkClass('/my-result')}>
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Mi resultado</span>
            </Link>
            <Link to="/admin" className={navLinkClass('/admin')}>
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Organizador</span>
            </Link>
          </nav>
        </div>
      </header>

      {!configured && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs sm:text-sm text-amber-900">
          Modo previo sin backend conectado: configura <code className="font-mono font-semibold">.env.local</code> y las Edge Functions de Supabase para persistir sorteos reales.
        </div>
      )}

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-6 px-4 mt-12">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>Amigo Invisible MVP — Sorteos privados sin cuentas tradicionales.</p>
          <div className="flex items-center gap-4">
            <Link to="/group-status" className="hover:text-slate-800 underline underline-offset-4">
              Estado del grupo y privacidad
            </Link>
            <Link to="/create" className="hover:text-slate-800 underline underline-offset-4">
              Crear sorteo
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
