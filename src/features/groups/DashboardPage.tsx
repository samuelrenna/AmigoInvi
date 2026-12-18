import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Crown, Plus, Users } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { invokeEdgeFunction } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import type { GroupSummary } from '../../types/database';
import { StatusBadge } from './StatusBadge';

function GroupList({ title, groups, empty }: { title: string; groups: GroupSummary[]; empty: string }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</h2>
      {groups.length === 0 ? (
        <p className="text-sm text-slate-500 italic">{empty}</p>
      ) : (
        <ul className="space-y-2.5">
          {groups.map((g) => (
            <li key={g.id}>
              <Link
                to={`/groups/${g.id}`}
                className="flex items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-3.5 hover:border-rose-300 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold text-slate-900 truncate">{g.name}</p>
                  <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {g.participant_count} {g.participant_count === 1 ? 'participante' : 'participantes'}
                    </span>
                    {g.is_owner ? (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <Crown className="w-3.5 h-3.5" />
                        Organizas tú{!g.is_participant && ' (no participas)'}
                      </span>
                    ) : (
                      <span>Organiza {g.owner_name}</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={g.status} />
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function DashboardPage() {
  const { displayName } = useAuth();
  const [groups, setGroups] = useState<GroupSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    invokeEdgeFunction<{ groups: GroupSummary[] }>('groups', { action: 'list_mine' }).then(({ data, error: fnError }) => {
      if (!active) return;
      if (fnError || !data) {
        setError(fnError || 'No se pudieron cargar tus sorteos.');
        setGroups([]);
        return;
      }
      setGroups(data.groups);
    });
    return () => {
      active = false;
    };
  }, []);

  const owned = (groups ?? []).filter((g) => g.is_owner);
  const joined = (groups ?? []).filter((g) => !g.is_owner);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hola, {displayName}</h1>
          <p className="text-sm text-slate-600 mt-1">Estos son tus sorteos.</p>
        </div>
        <Link to="/create">
          <Button>
            <Plus className="w-4 h-4" />
            Crear sorteo
          </Button>
        </Link>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {groups === null ? (
        <p className="text-sm text-slate-500">Cargando tus sorteos…</p>
      ) : groups.length === 0 && !error ? (
        <Card className="text-center space-y-3 py-10">
          <p className="text-base font-semibold text-slate-900">Todavía no tienes sorteos</p>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">
            Crea uno e invita a tu gente, o abre el enlace de invitación que te hayan enviado.
          </p>
          <div>
            <Link to="/create">
              <Button>Crear mi primer sorteo</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <GroupList title="Sorteos que organizo" groups={owned} empty="Aún no has creado ningún sorteo." />
          <GroupList title="Sorteos en los que participo" groups={joined} empty="Nadie te ha invitado todavía." />
        </>
      )}
    </div>
  );
}
