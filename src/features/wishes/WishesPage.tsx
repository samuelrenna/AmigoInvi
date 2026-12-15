import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, ExternalLink, Gift } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { invokeEdgeFunction } from '../../lib/supabase';
import {
  clearSensitiveUrlFragment,
  extractTokenFromHashOrQuery,
  formatStatusLabel,
  getStoredParticipantToken,
  isValidHttpUrl,
  setStoredParticipantToken,
} from '../../lib/utils';
import type { ParticipantSessionData, Wish } from '../../types/database';

const MAX_WISHES = 5;

export function WishesPage() {
  const [tokenInput, setTokenInput] = useState(() => getStoredParticipantToken() || '');
  const [activeToken, setActiveToken] = useState<string | null>(() => getStoredParticipantToken());
  const [session, setSession] = useState<ParticipantSessionData | null>(null);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function loadSession(tokenToUse: string) {
    setLoading(true);
    setError(null);
    const { data, error: fnError } = await invokeEdgeFunction<
      ParticipantSessionData,
      { participant_token: string; action: 'list' }
    >('update-wishes', {
      participant_token: tokenToUse,
      action: 'list',
    });
    setLoading(false);

    if (fnError || !data) {
      setSession(null);
      setError(fnError || 'Token de participante no válido.');
      return;
    }

    setSession(data);
    setWishes(data.wishes);
  }

  useEffect(() => {
    const tokenFromUrl = extractTokenFromHashOrQuery('participant_token');
    if (tokenFromUrl) {
      setStoredParticipantToken(tokenFromUrl);
      setTokenInput(tokenFromUrl);
      setActiveToken(tokenFromUrl);
      clearSensitiveUrlFragment();
      void loadSession(tokenFromUrl);
      return;
    }

    const stored = getStoredParticipantToken();
    if (stored) {
      setActiveToken(stored);
      void loadSession(stored);
    }
  }, []);

  function handleTokenLogin(e: FormEvent) {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      setError('Introduce tu token privado de participante.');
      return;
    }
    setStoredParticipantToken(trimmed);
    setActiveToken(trimmed);
    void loadSession(trimmed);
  }

  async function handleAddWish(e: FormEvent) {
    e.preventDefault();
    if (!activeToken) return;
    setError(null);
    setNotice(null);

    if (session && session.group.status !== 'OPEN') {
      setError('El grupo ya no está abierto; no se pueden añadir deseos.');
      return;
    }

    if (wishes.length >= MAX_WISHES) {
      setError(`Solo puedes tener hasta ${MAX_WISHES} deseos.`);
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('El título del deseo es obligatorio.');
      return;
    }

    if (url.trim() && !isValidHttpUrl(url)) {
      setError('La URL debe empezar por http:// o https://.');
      return;
    }

    setSaving(true);
    const { data, error: fnError } = await invokeEdgeFunction<
      { wishes: Wish[] },
      {
        participant_token: string;
        action: 'create';
        wish: { title: string; description?: string; url?: string };
      }
    >('update-wishes', {
      participant_token: activeToken,
      action: 'create',
      wish: {
        title: trimmedTitle,
        description: description.trim() || undefined,
        url: url.trim() || undefined,
      },
    });
    setSaving(false);

    if (fnError) {
      setError(fnError);
      return;
    }

    if (data?.wishes) {
      setWishes(data.wishes);
    }
    setTitle('');
    setDescription('');
    setUrl('');
    setNotice('Deseo añadido a tu lista.');
  }

  async function handleDeleteWish(wishId: string) {
    if (!activeToken) return;
    setError(null);
    setNotice(null);
    setSaving(true);

    const { data, error: fnError } = await invokeEdgeFunction<
      { wishes: Wish[] },
      { participant_token: string; action: 'delete'; wish_id: string }
    >('update-wishes', {
      participant_token: activeToken,
      action: 'delete',
      wish_id: wishId,
    });
    setSaving(false);

    if (fnError) {
      setError(fnError);
      return;
    }

    if (data?.wishes) {
      setWishes(data.wishes);
    } else {
      setWishes((prev) => prev.filter((w) => w.id !== wishId));
    }
    setNotice('Deseo eliminado.');
  }

  const isEditable = session?.group.status === 'OPEN';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mi lista de deseos</h1>
          <p className="text-sm text-slate-600 mt-1">
            Añade hasta {MAX_WISHES} ideas de regalo mientras el grupo esté abierto.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          {wishes.length}/{MAX_WISHES} deseos
        </span>
      </div>

      <Card>
        <form onSubmit={handleTokenLogin} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Tu token privado de participante"
            aria-label="Token privado de participante"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
          />
          <Button type="submit" disabled={loading}>
            {loading ? 'Cargando...' : 'Cargar mi lista'}
          </Button>
        </form>
      </Card>

      {error && <Alert variant="error">{error}</Alert>}
      {notice && <Alert variant="success">{notice}</Alert>}

      {session && !isEditable && (
        <Alert variant="warning">
          El grupo <strong>{session.group.name}</strong> está en estado{' '}
          <strong>{formatStatusLabel(session.group.status)}</strong>. La lista de deseos es de solo
          lectura.
        </Alert>
      )}

      {session && isEditable && wishes.length < MAX_WISHES && (
        <Card>
          <h2 className="text-base font-semibold text-slate-900 mb-3">Añadir un deseo</h2>
          <form onSubmit={handleAddWish} className="space-y-3">
            <div>
              <label htmlFor="wish-title" className="block text-xs font-medium text-slate-700 mb-1">
                Título del deseo <span className="text-rose-600">*</span>
              </label>
              <input
                id="wish-title"
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Libro de fotografía o taza térmica"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
              />
            </div>

            <div>
              <label htmlFor="wish-desc" className="block text-xs font-medium text-slate-700 mb-1">
                Descripción o talla/color (opcional)
              </label>
              <input
                id="wish-desc"
                type="text"
                maxLength={250}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej. Tapa dura, color verde..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
              />
            </div>

            <div>
              <label htmlFor="wish-url" className="block text-xs font-medium text-slate-700 mb-1">
                Enlace de referencia (opcional)
              </label>
              <input
                id="wish-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://ejemplo.com/producto"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
              />
            </div>

            <Button type="submit" disabled={saving}>
              <Plus className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Añadir deseo'}
            </Button>
          </form>
        </Card>
      )}

      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Gift className="w-4 h-4 text-rose-600" />
          Tus deseos guardados
        </div>

        {wishes.length === 0 ? (
          <p className="text-sm text-slate-500 py-2">
            Aún no has añadido ningún deseo. Tener deseos es opcional, pero ayuda mucho a quien te
            regale.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {wishes.map((wish, idx) => (
              <li
                key={wish.id}
                className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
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
                      Ver enlace
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                </div>

                {isEditable && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDeleteWish(wish.id)}
                    disabled={saving}
                    aria-label={`Eliminar ${wish.title}`}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
