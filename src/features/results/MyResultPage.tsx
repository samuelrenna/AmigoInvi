import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles, ExternalLink, Clock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { invokeEdgeFunction } from '../../lib/supabase';
import {
  clearSensitiveUrlFragment,
  extractTokenFromHashOrQuery,
  getStoredParticipantToken,
  setStoredParticipantToken,
} from '../../lib/utils';
import type { DrawResultData } from '../../types/database';

export function MyResultPage() {
  const [tokenInput, setTokenInput] = useState(() => getStoredParticipantToken() || '');
  const [result, setResult] = useState<DrawResultData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchResult(tokenToUse: string) {
    setLoading(true);
    setError(null);
    const { data, error: fnError } = await invokeEdgeFunction<
      DrawResultData,
      { participant_token: string }
    >('get-my-result', {
      participant_token: tokenToUse,
    });
    setLoading(false);

    if (fnError || !data) {
      setResult(null);
      setError(fnError || 'No se pudo consultar tu resultado.');
      return;
    }

    setResult(data);
  }

  useEffect(() => {
    const tokenFromUrl = extractTokenFromHashOrQuery('participant_token');
    if (tokenFromUrl) {
      setStoredParticipantToken(tokenFromUrl);
      setTokenInput(tokenFromUrl);
      clearSensitiveUrlFragment();
      void fetchResult(tokenFromUrl);
      return;
    }

    const stored = getStoredParticipantToken();
    if (stored) {
      void fetchResult(stored);
    }
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      setError('Introduce tu token privado de participante.');
      return;
    }
    setStoredParticipantToken(trimmed);
    void fetchResult(trimmed);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Tu Amigo Invisible</h1>
        <p className="text-sm text-slate-600 mt-1">
          Consulta aquí a quién te ha tocado regalar y revisa su lista de deseos.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Tu token privado de participante"
            aria-label="Token privado de participante"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
          />
          <Button type="submit" disabled={loading}>
            {loading ? 'Consultando...' : 'Ver mi resultado'}
          </Button>
        </form>
      </Card>

      {error && <Alert variant="error">{error}</Alert>}

      {result && result.status !== 'DRAWN' && (
        <Card className="text-center py-8 space-y-2">
          <Clock className="w-8 h-8 text-amber-500 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">
            El sorteo todavía no está disponible
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            El grupo <strong>{result.group_name}</strong> está actualmente en estado{' '}
            <strong>{result.status}</strong>. Vuelve a comprobarlo cuando el organizador ejecute
            el sorteo.
          </p>
        </Card>
      )}

      {result && result.status === 'DRAWN' && result.receiver_name && (
        <div className="space-y-4">
          <Card className="bg-gradient-to-br from-rose-50 to-white border-rose-200 text-center py-8">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-700 mb-2">
              <Sparkles className="w-4 h-4" />
              Te ha tocado regalar a
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900">{result.receiver_name}</h2>
            <p className="text-xs text-slate-500 mt-2">Grupo: {result.group_name}</p>
          </Card>

          <Card className="space-y-3">
            <h3 className="text-base font-semibold text-slate-900">
              Lista de deseos de {result.receiver_name}
            </h3>

            {result.receiver_wishes.length === 0 ? (
              <p className="text-sm text-slate-500">
                {result.receiver_name} no ha registrado deseos todavía. ¡Puedes sorprenderle con
                una idea propia!
              </p>
            ) : (
              <ul className="space-y-2.5">
                {result.receiver_wishes.map((wish, idx) => (
                  <li
                    key={wish.id}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {idx + 1}. {wish.title}
                    </p>
                    {wish.description && (
                      <p className="text-xs text-slate-600">{wish.description}</p>
                    )}
                    {wish.url && (
                      <a
                        href={wish.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline break-all"
                      >
                        Abrir enlace de referencia
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
