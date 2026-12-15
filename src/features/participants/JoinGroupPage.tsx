import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { UserPlus, Check, Copy, ArrowRight } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { invokeEdgeFunction } from '../../lib/supabase';
import { setStoredParticipantToken } from '../../lib/utils';

interface JoinGroupResponse {
  group_name: string;
  participant_id: string;
  display_name: string;
  participant_token: string;
  private_access_url: string;
}

export function JoinGroupPage() {
  const { inviteToken } = useParams<{ inviteToken: string }>();
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState<JoinGroupResponse | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setError(null);
    setJoined(null);
  }, [inviteToken]);

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!inviteToken) {
      setError('Falta el token de invitación en la URL.');
      return;
    }

    const trimmed = displayName.trim();
    if (!trimmed) {
      setError('Indica tu nombre para unirte al grupo.');
      return;
    }

    setLoading(true);
    const { data, error: fnError } = await invokeEdgeFunction<
      JoinGroupResponse,
      { invite_token: string; display_name: string }
    >('join-group', {
      invite_token: inviteToken,
      display_name: trimmed,
    });
    setLoading(false);

    if (fnError || !data) {
      setError(
        fnError ||
          'No fue posible incorporarte. Comprueba que el grupo esté abierto y que tu nombre no esté repetido.'
      );
      return;
    }

    setStoredParticipantToken(data.participant_token);
    setJoined(data);
  }

  async function handleCopyLink() {
    if (!joined) return;
    try {
      await navigator.clipboard.writeText(joined.private_access_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copia tu enlace privado manualmente desde el campo de texto.');
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Unirte al sorteo</h1>
        <p className="text-sm text-slate-600 mt-1">
          Elige cómo quieres que te vean los demás participantes dentro de este grupo.
        </p>
      </div>

      {!joined ? (
        <Card>
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label
                htmlFor="participant-name"
                className="block text-sm font-medium text-slate-800 mb-1"
              >
                Tu nombre <span className="text-rose-600">*</span>
              </label>
              <input
                id="participant-name"
                type="text"
                required
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ej. Lucía"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                No puede coincidir con el nombre de otra persona ya inscrita en el grupo.
              </p>
            </div>

            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" disabled={loading} className="w-full">
              <UserPlus className="w-4 h-4" />
              {loading ? 'Uniéndome...' : 'Unirme al grupo'}
            </Button>
          </form>
        </Card>
      ) : (
        <div className="space-y-4">
          <Alert variant="success" title={`¡Bienvenido/a, ${joined.display_name}!`}>
            Ya formas parte de <strong>{joined.group_name}</strong>. Guarda tu enlace privado para
            añadir tus deseos y descubrir tu asignación cuando toque.
          </Alert>

          <Card className="space-y-3">
            <p className="text-sm font-semibold text-slate-900">Tu enlace privado personal</p>
            <p className="text-xs text-slate-600">
              No compartas este enlace con nadie: es tu llave personal para este sorteo.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={joined.private_access_url}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-700"
              />
              <Button variant="secondary" size="sm" onClick={handleCopyLink}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copiado' : 'Copiar'}
              </Button>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <Link to="/my-wishes" className="flex-1">
                <Button className="w-full">
                  Añadir mis deseos
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/my-result" className="flex-1">
                <Button variant="secondary" className="w-full">
                  Ir a mi resultado
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
