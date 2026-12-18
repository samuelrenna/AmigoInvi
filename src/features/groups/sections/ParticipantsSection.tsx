import { useState } from 'react';
import { Crown, UserMinus, Users } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Alert } from '../../../components/feedback/Alert';
import { invokeEdgeFunction } from '../../../lib/supabase';
import type { GroupDetail, GroupParticipant } from '../../../types/database';

interface Props {
  detail: GroupDetail;
  onChanged: () => Promise<void>;
}

export function ParticipantsSection({ detail, onChanged }: Props) {
  const canRemove = Boolean(detail.admin?.can_remove_participants);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove(p: GroupParticipant) {
    setBusy(true);
    setError(null);
    const { error: fnError } = await invokeEdgeFunction('group-admin', {
      action: 'remove_participant',
      group_id: detail.group.id,
      participant_id: p.id,
    });
    setBusy(false);
    setConfirming(null);
    if (fnError) {
      setError(fnError);
      return;
    }
    await onChanged();
  }

  const missing = Math.max(0, detail.min_participants - detail.participant_count);

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Users className="w-4 h-4 text-rose-600" />
          Participantes ({detail.participant_count})
        </h2>
        {detail.group.status === 'OPEN' && missing > 0 && (
          <span className="text-xs text-slate-500">{missing === 1 ? 'Falta 1' : `Faltan ${missing}`} para el mínimo de {detail.min_participants}</span>
        )}
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {detail.participants.length === 0 ? (
        <p className="text-sm text-slate-500 italic">Todavía no hay participantes.</p>
      ) : (
        <ul className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
          {detail.participants.map((p) => (
            <li key={p.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-sm bg-white">
              <span className="flex items-center gap-1.5 font-medium text-slate-800 min-w-0">
                <span className="truncate">{p.display_name}</span>
                {p.is_me && <span className="text-xs font-normal text-slate-500">(tú)</span>}
                {p.is_owner && <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-label="Organizador" />}
              </span>
              <span className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-slate-500">
                  {p.wish_count} {p.wish_count === 1 ? 'deseo' : 'deseos'}
                </span>
                {canRemove &&
                  (confirming === p.id ? (
                    <>
                      <Button size="sm" variant="danger" disabled={busy} onClick={() => void remove(p)}>
                        {busy ? 'Quitando…' : 'Quitar'}
                      </Button>
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirming(null)}>
                        No
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirming(p.id)}
                      aria-label={`Quitar a ${p.display_name}`}
                    >
                      <UserMinus className="w-4 h-4 text-red-600" />
                    </Button>
                  ))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
