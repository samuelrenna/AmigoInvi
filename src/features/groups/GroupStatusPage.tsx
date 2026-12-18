import { Link } from 'react-router-dom';
import { ShieldCheck, Info } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../lib/auth';

export function GroupStatusPage() {
  const { session } = useAuth();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Cómo funciona y privacidad</h1>
        <p className="text-sm text-slate-600 mt-1">El ciclo de vida de un sorteo y qué datos ve cada persona.</p>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Info className="w-5 h-5 text-rose-600" />
          Pasos de un sorteo
        </div>
        <ol className="space-y-2.5 text-sm text-slate-700 list-decimal pl-5">
          <li>
            <strong>Inscripciones abiertas:</strong> el organizador comparte el enlace de invitación. Cada persona entra
            con su cuenta (o la crea) y añade hasta 5 deseos. El organizador puede editar el sorteo y quitar
            participantes.
          </li>
          <li>
            <strong>Inscripciones cerradas:</strong> ya no se une nadie ni cambian los deseos. Hacen falta al menos 3
            participantes. Si falta alguien, el organizador puede reabrirlas.
          </li>
          <li>
            <strong>Sorteo realizado:</strong> definitivo, sin autorregalos ni parejas recíprocas (A ↔ B). Cada
            participante ve en su cuenta a quién le regala y su lista de deseos.
          </li>
          <li>
            <strong>Cancelado:</strong> el organizador puede cancelar o borrar un sorteo que aún no se ha realizado.
          </li>
        </ol>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <ShieldCheck className="w-5 h-5 text-rose-600" />
          Privacidad
        </div>
        <ul className="space-y-2 text-sm text-slate-600 leading-relaxed list-disc pl-5">
          <li>Cada participante solo ve su propia asignación. El organizador tampoco ve quién regala a quién.</li>
          <li>Los participantes de un sorteo ven los nombres de los demás y cuántos deseos tiene cada uno, no su contenido.</li>
          <li>Solo el organizador ve el enlace de invitación y puede cambiarlo si se ha compartido donde no debía.</li>
        </ul>
        <p className="text-xs text-slate-500 leading-relaxed">
          Nota de transparencia: quien administra la infraestructura (la base de datos) podría técnicamente consultar
          las asignaciones.
        </p>
        <div className="pt-2">
          <Link to={session ? '/create' : '/register'}>
            <Button>{session ? 'Crear un sorteo' : 'Crear cuenta'}</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
