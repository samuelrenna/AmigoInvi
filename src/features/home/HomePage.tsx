import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Shield, Users, Sparkles } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { inputClass } from '../../components/ui/Field';
import { useAuth } from '../../lib/auth';

export function HomePage() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const [inviteInput, setInviteInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!loading && session) return <Navigate to="/dashboard" replace />;

  function handleJoinSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const raw = inviteInput.trim();
    const match = raw.match(/join\/([0-9a-f]{32,128})/i) ?? raw.match(/^([0-9a-f]{32,128})$/i);
    if (!match) {
      setError('Pega el enlace completo que te enviaron (termina en /join/…).');
      return;
    }
    navigate(`/join/${match[1].toLowerCase()}`);
  }

  return (
    <div className="space-y-10">
      <section className="text-center max-w-2xl mx-auto space-y-5 pt-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          <Sparkles className="w-3.5 h-3.5" />
          Sorteos limpios y privados
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
          Organiza tu Amigo Invisible en minutos
        </h1>
        <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
          Crea tu cuenta, monta un sorteo, comparte el enlace de invitación y deja que cada persona añada hasta cinco
          deseos. Nadie ve el resultado de los demás, ni siquiera quien organiza.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link to="/register" className="w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto">
              Crear cuenta gratis
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link to="/login" className="w-full sm:w-auto">
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              Ya tengo cuenta
            </Button>
          </Link>
        </div>
      </section>

      <section className="max-w-xl mx-auto">
        <Card>
          <h2 className="text-base font-semibold text-slate-900 mb-1">¿Te han invitado a un sorteo?</h2>
          <p className="text-xs sm:text-sm text-slate-600 mb-4">
            Abre el enlace que te enviaron o pégalo aquí. Si aún no tienes cuenta, te la pediremos y te uniremos al
            sorteo automáticamente.
          </p>
          <form onSubmit={handleJoinSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value)}
              placeholder="https://…/join/…"
              aria-label="Enlace de invitación"
              className={`flex-1 ${inputClass}`}
            />
            <Button type="submit">Ir a la invitación</Button>
          </form>
          {error && <p className="mt-2.5 text-xs text-red-600 font-medium">{error}</p>}
        </Card>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <Users className="w-5 h-5 text-rose-600 mb-2.5" />
          <h3 className="font-semibold text-slate-900 text-sm">Todo en tu cuenta</h3>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            Los sorteos que organizas y en los que participas, tus deseos y tu resultado, siempre a mano.
          </p>
        </Card>
        <Card>
          <Lock className="w-5 h-5 text-rose-600 mb-2.5" />
          <h3 className="font-semibold text-slate-900 text-sm">Sin intercambios mutuos</h3>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            Sorteo criptográfico en servidor que evita autorregalos y parejas recíprocas (A ↔ B).
          </p>
        </Card>
        <Card>
          <Shield className="w-5 h-5 text-rose-600 mb-2.5" />
          <h3 className="font-semibold text-slate-900 text-sm">Privacidad real</h3>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            Cada participante solo ve a quién le regala; el organizador nunca ve las asignaciones.
          </p>
        </Card>
      </section>
    </div>
  );
}
