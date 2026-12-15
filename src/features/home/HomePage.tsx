import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Shield, Users, Sparkles } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function HomePage() {
  const navigate = useNavigate();
  const [inviteInput, setInviteInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleJoinSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const raw = inviteInput.trim();
    if (!raw) {
      setError('Introduce un enlace o código de invitación.');
      return;
    }

    try {
      if (raw.startsWith('http://') || raw.startsWith('https://')) {
        const url = new URL(raw);
        const match = url.pathname.match(/\/join\/([^/?#]+)/);
        if (match && match[1]) {
          navigate(`/join/${encodeURIComponent(match[1])}`);
          return;
        }
      }
      const joinMatch = raw.match(/join\/([^/?#]+)/);
      const token = joinMatch ? joinMatch[1] : raw;
      navigate(`/join/${encodeURIComponent(token)}`);
    } catch {
      setError('El enlace o código introducido no tiene un formato válido.');
    }
  }

  return (
    <div className="space-y-10">
      <section className="text-center max-w-2xl mx-auto space-y-5 pt-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          <Sparkles className="w-3.5 h-3.5" />
          Sorteos limpios, privados y sin registro
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
          Organiza tu Amigo Invisible en minutos
        </h1>
        <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
          Crea un grupo, comparte el enlace de invitación, deja que cada persona añada hasta cinco
          deseos y ejecuta un sorteo justo donde nadie ve el resultado de los demás.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link to="/create" className="w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto">
              Crear sorteo
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link to="/group-status" className="w-full sm:w-auto">
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              Consultar estado del grupo
            </Button>
          </Link>
        </div>
      </section>

      <section className="max-w-xl mx-auto">
        <Card>
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            ¿Tienes un enlace o código de invitación?
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mb-4">
            Pega aquí tu enlace de invitación para apuntarte al grupo antes de que cierren las inscripciones.
          </p>
          <form onSubmit={handleJoinSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value)}
              placeholder="Ej. https://.../join/abc123 o código de invitación"
              aria-label="Enlace o código de invitación"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
            />
            <Button type="submit">Unirme a un sorteo</Button>
          </form>
          {error && <p className="mt-2.5 text-xs text-red-600 font-medium">{error}</p>}
        </Card>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <Users className="w-5 h-5 text-rose-600 mb-2.5" />
          <h3 className="font-semibold text-slate-900 text-sm">Mínimo 3 participantes</h3>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            Nombres únicos por grupo y hasta 5 deseos con título, notas y enlace opcional para cada persona.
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
            Cada participante solo ve su asignación y el organizador nunca accede al listado completo.
          </p>
        </Card>
      </section>
    </div>
  );
}
