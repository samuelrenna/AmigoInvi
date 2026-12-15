import { Link } from 'react-router-dom';
import { ShieldCheck, Info } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export function GroupStatusPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Estados del sorteo y privacidad</h1>
        <p className="text-sm text-slate-600 mt-1">
          Cómo funciona el ciclo de vida de un grupo y qué garantiza este MVP.
        </p>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Info className="w-5 h-5 text-rose-600" />
          Estados de un grupo
        </div>
        <ul className="space-y-2.5 text-sm text-slate-700">
          <li>
            <strong className="text-emerald-700">OPEN (Abierto):</strong> se aceptan participantes
            con nombres únicos y cada uno puede editar hasta 5 deseos.
          </li>
          <li>
            <strong className="text-amber-800">CLOSED (Cerrado):</strong> bloquea nuevas altas y
            ediciones de deseos (requiere al menos 3 participantes) para preparar el sorteo.
          </li>
          <li>
            <strong className="text-rose-700">DRAWN (Sorteado):</strong> sorteo definitivo sin
            autorregalos ni intercambios mutuos. Cada participante consulta solo su destino.
          </li>
          <li>
            <strong className="text-slate-700">CANCELLED (Cancelado):</strong> el grupo se canceló
            antes de sortear y no se generan asignaciones.
          </li>
        </ul>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <ShieldCheck className="w-5 h-5 text-rose-600" />
          Privacidad y alcance técnico
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          El organizador gestiona los tiempos y ve quién está inscrito, pero la aplicación no le
          muestra el listado de asignaciones. Cada participante accede únicamente a su propio
          resultado mediante su token privado.
        </p>
        <p className="text-xs text-slate-500 leading-relaxed">
          Nota de transparencia: este MVP no promete anonimato técnico absoluto frente a una
          administración de infraestructura con acceso directo a la base de datos.
        </p>
        <div className="pt-2">
          <Link to="/create">
            <Button>Crear un sorteo</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
