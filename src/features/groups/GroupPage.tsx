import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { invokeEdgeFunction } from '../../lib/supabase';
import type { GroupDetail } from '../../types/database';
import { StatusBadge } from './StatusBadge';
import { ParticipantsSection } from './sections/ParticipantsSection';
import { WishesSection } from './sections/WishesSection';
import { ResultSection } from './sections/ResultSection';
import { OrganizerPanel } from './sections/OrganizerPanel';

export function GroupPage() {
  const { groupId = '' } = useParams<{ groupId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  // Avisos de "sorteo creado" / "ya estás dentro": se muestran una vez y no vuelven al recargar
  const [flags] = useState(() => (location.state ?? {}) as { justCreated?: boolean; justJoined?: boolean });
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  const [detail, setDetail] = useState<GroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const { data, error: fnError } = await invokeEdgeFunction<GroupDetail>('groups', { action: 'get', group_id: groupId });
    setLoading(false);
    if (fnError || !data) {
      setError(fnError || 'No se pudo cargar el sorteo.');
      setDetail(null);
      return;
    }
    setError(null);
    setDetail(data);
  }, [groupId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!detail) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4" /> Mis sorteos
        </Link>
        {loading ? <p className="text-sm text-slate-500">Cargando sorteo…</p> : <Alert variant="error">{error}</Alert>}
      </div>
    );
  }

  const { group } = detail;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4" /> Mis sorteos
        </Link>
        <Button variant="ghost" size="sm" onClick={() => void reload()} disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </div>

      {flags.justCreated && detail.is_owner && (
        <Alert variant="success" title="Sorteo creado">
          Copia el enlace de invitación de abajo y compártelo con quienes vayan a participar.
        </Alert>
      )}
      {flags.justJoined && detail.me && (
        <Alert variant="success" title={`¡Ya estás dentro, ${detail.me.display_name}!`}>
          Añade tus deseos para ayudar a quien te toque regalar.
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      <Card className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-slate-900 break-words">{group.name}</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {detail.is_owner ? 'Organizas tú' : `Organiza ${detail.owner_name}`}
            </p>
          </div>
          <StatusBadge status={group.status} />
        </div>
        {group.description && <p className="text-sm text-slate-600 whitespace-pre-line">{group.description}</p>}
      </Card>

      {detail.me && group.status === 'DRAWN' && <ResultSection result={detail.result} />}

      {detail.admin && <OrganizerPanel detail={detail} admin={detail.admin} onChanged={reload} />}

      {detail.me && <WishesSection groupId={group.id} status={group.status} initialWishes={detail.me.wishes} onChanged={() => void reload()} />}

      <ParticipantsSection detail={detail} onChanged={reload} />

      {!detail.me && detail.is_owner && (
        <p className="text-xs text-slate-500 text-center">
          No participas en este sorteo: solo lo organizas. Si quieres participar, abre tu propio enlace de invitación.
        </p>
      )}
    </div>
  );
}
