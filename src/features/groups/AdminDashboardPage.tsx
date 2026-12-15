import { useEffect, useState, type FormEvent } from 'react';
import { Lock, Shuffle, Users, RefreshCw, ShieldAlert } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { invokeEdgeFunction } from '../../lib/supabase';
import {
  clearSensitiveUrlFragment,
  extractTokenFromHashOrQuery,
  formatStatusBadgeClasses,
  formatStatusLabel,
  getStoredAdminToken,
  setStoredAdminToken,
} from '../../lib/utils';
import type { AdminDashboardData } from '../../types/database';

export function AdminDashboardPage() {
  const [tokenInput, setTokenInput] = useState(() => getStoredAdminToken() || '');
  const [activeToken, setActiveToken] = useState<string | null>(() => getStoredAdminToken());
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<'close' | 'draw' | null>(null);
  const [confirmDraw, setConfirmDraw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function loadDashboard(tokenToUse: string) {
    setLoading(true);
    setError(null);
    const { data, error: fnError } = await invokeEdgeFunction<
      AdminDashboardData,
      { admin_token: string }
    >('get-admin-dashboard', { admin_token: tokenToUse });
    setLoading(false);

    if (fnError || !data) {
      setDashboard(null);
      setError(fnError || 'Token administrativo no válido o revocado.');
      return;
    }

    setDashboard(data);
  }

  useEffect(() => {
    const tokenFromUrl = extractTokenFromHashOrQuery('admin_token');
    if (tokenFromUrl) {
      setStoredAdminToken(tokenFromUrl);
      setTokenInput(tokenFromUrl);
      setActiveToken(tokenFromUrl);
      clearSensitiveUrlFragment();
      void loadDashboard(tokenFromUrl);
      return;
    }

    const stored = getStoredAdminToken();
    if (stored) {
      setActiveToken(stored);
      void loadDashboard(stored);
    }
  }, []);

  function handleTokenSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      setError('Introduce tu token de organizador.');
      return;
    }
    setStoredAdminToken(trimmed);
    setActiveToken(trimmed);
    void loadDashboard(trimmed);
  }

  async function handleCloseGroup() {
    if (!activeToken) return;
    setActionLoading('close');
    setError(null);
    setNotice(null);

    const { error: fnError } = await invokeEdgeFunction<
      { ok: boolean },
      { admin_token: string }
    >('close-group', { admin_token: activeToken });

    setActionLoading(null);
    if (fnError) {
      setError(fnError);
      return;
    }

    setNotice('Las inscripciones se han cerrado. Ya no entrarán más participantes ni cambiarán deseos.');
    await loadDashboard(activeToken);
  }

  async function handleRunDraw() {
    if (!activeToken) return;
    setActionLoading('draw');
    setError(null);
    setNotice(null);

    const { data, error: fnError } = await invokeEdgeFunction<
      { ok: boolean; participant_count: number },
      { admin_token: string }
    >('run-draw', { admin_token: activeToken });

    setActionLoading(null);
    setConfirmDraw(false);

    if (fnError) {
      setError(fnError);
      return;
    }

    setNotice(
      `Sorteo completado para ${data?.participant_count ?? dashboard?.participant_count ?? ''} participantes. Por privacidad, las asignaciones no se muestran aquí.`
    );
    await loadDashboard(activeToken);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Panel del organizador</h1>
          <p className="text-sm text-slate-600 mt-1">
            Gestiona el cierre de inscripciones y ejecuta el sorteo único sin ver las asignaciones.
          </p>
        </div>
        {activeToken && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadDashboard(activeToken)}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        )}
      </div>

      <Card>
        <form onSubmit={handleTokenSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Pega tu token administrativo"
            aria-label="Token administrativo"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
          />
          <Button type="submit" disabled={loading}>
            {loading ? 'Validando...' : 'Abrir panel'}
          </Button>
        </form>
      </Card>

      {error && <Alert variant="error">{error}</Alert>}
      {notice && <Alert variant="success">{notice}</Alert>}

      {dashboard && (
        <div className="space-y-5">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{dashboard.group_name}</h2>
                {dashboard.group_description && (
                  <p className="text-sm text-slate-600 mt-1">{dashboard.group_description}</p>
                )}
              </div>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${formatStatusBadgeClasses(
                  dashboard.status
                )}`}
              >
                {formatStatusLabel(dashboard.status)}
              </span>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-200/70">
              <Users className="w-4 h-4 text-rose-600" />
              <span>
                <strong>{dashboard.participant_count}</strong>{' '}
                {dashboard.participant_count === 1 ? 'participante inscrito' : 'participantes inscritos'}{' '}
                (mínimo requerido: 3)
              </span>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Participantes inscritos
              </h3>
              {dashboard.participants.length === 0 ? (
                <p className="text-sm text-slate-500 italic">Todavía no hay participantes.</p>
              ) : (
                <ul className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                  {dashboard.participants.map((p) => (
                    <li
                      key={p.id}
                      className="px-4 py-2.5 flex items-center justify-between text-sm bg-white"
                    >
                      <span className="font-medium text-slate-800">{p.display_name}</span>
                      <span className="text-xs text-slate-500">
                        {p.wish_count} {p.wish_count === 1 ? 'deseo' : 'deseos'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              Acciones del sorteo
            </div>

            {dashboard.status === 'OPEN' && (
              <div className="space-y-2">
                <p className="text-xs text-slate-600">
                  {dashboard.participant_count >= 3
                    ? 'Ya hay al menos 3 participantes. Puedes cerrar inscripciones cuando estén listos.'
                    : `Faltan ${3 - dashboard.participant_count} participante(s) para alcanzar el mínimo de 3.`}
                </p>
                <Button
                  onClick={handleCloseGroup}
                  disabled={!dashboard.can_close || actionLoading !== null}
                >
                  <Lock className="w-4 h-4" />
                  {actionLoading === 'close' ? 'Cerrando...' : 'Cerrar inscripciones'}
                </Button>
              </div>
            )}

            {dashboard.status === 'CLOSED' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">
                  Las inscripciones están cerradas. Al ejecutar el sorteo se asignarán los regalos
                  de forma definitiva y no se podrá repetir.
                </p>
                {!confirmDraw ? (
                  <Button
                    onClick={() => setConfirmDraw(true)}
                    disabled={!dashboard.can_draw || actionLoading !== null}
                  >
                    <Shuffle className="w-4 h-4" />
                    Realizar sorteo
                  </Button>
                ) : (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                    <p className="text-xs font-semibold text-amber-950">
                      ¿Confirmas que deseas realizar el sorteo ahora? Esta acción es irreversible.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={handleRunDraw}
                        disabled={actionLoading !== null}
                      >
                        {actionLoading === 'draw' ? 'Ejecutando sorteo...' : 'Sí, ejecutar sorteo'}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setConfirmDraw(false)}
                        disabled={actionLoading !== null}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {dashboard.status === 'DRAWN' && (
              <Alert variant="info">
                El sorteo ya fue realizado. Cada participante puede consultar su asignación en su
                enlace privado.
              </Alert>
            )}

            {dashboard.status === 'CANCELLED' && (
              <Alert variant="warning">Este grupo fue cancelado y no se realizará sorteo.</Alert>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
