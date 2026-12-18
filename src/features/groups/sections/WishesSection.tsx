import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Gift, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Alert } from '../../../components/feedback/Alert';
import { Field } from '../../../components/ui/Field';
import { invokeEdgeFunction } from '../../../lib/supabase';
import { isValidHttpUrl } from '../../../lib/utils';
import type { GroupStatus, Wish } from '../../../types/database';

const MAX_WISHES = 5;

interface Props {
  groupId: string;
  status: GroupStatus;
  initialWishes: Wish[];
  /** Avisa a la página para refrescar los contadores de deseos. */
  onChanged: () => void;
}

export function WishesSection({ groupId, status, initialWishes, onChanged }: Props) {
  const [wishes, setWishes] = useState<Wish[]>(initialWishes);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setWishes(initialWishes), [initialWishes]);

  const editable = status === 'OPEN';

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('El título del deseo es obligatorio.');
      return;
    }
    if (url.trim() && !isValidHttpUrl(url)) {
      setError('La URL debe empezar por http:// o https://.');
      return;
    }
    setSaving(true);
    const { data, error: fnError } = await invokeEdgeFunction<{ wishes: Wish[] }>('wishes', {
      action: 'create',
      group_id: groupId,
      wish: { title: title.trim(), description: description.trim() || undefined, url: url.trim() || undefined },
    });
    setSaving(false);
    if (fnError || !data) {
      setError(fnError || 'No se pudo guardar el deseo.');
      return;
    }
    setWishes(data.wishes);
    onChanged();
    setTitle('');
    setDescription('');
    setUrl('');
  }

  async function handleDelete(wishId: string) {
    setError(null);
    setSaving(true);
    const { data, error: fnError } = await invokeEdgeFunction<{ wishes: Wish[] }>('wishes', {
      action: 'delete',
      group_id: groupId,
      wish_id: wishId,
    });
    setSaving(false);
    if (fnError || !data) {
      setError(fnError || 'No se pudo borrar el deseo.');
      return;
    }
    setWishes(data.wishes);
    onChanged();
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Gift className="w-4 h-4 text-rose-600" />
          Mi lista de deseos
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          {wishes.length}/{MAX_WISHES}
        </span>
      </div>

      {!editable && (
        <p className="text-xs text-slate-500">
          Las inscripciones están cerradas, así que tu lista ya no se puede cambiar.
        </p>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {wishes.length === 0 ? (
        <p className="text-sm text-slate-500">
          Aún no has añadido deseos. Es opcional, pero ayuda mucho a quien te regale.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {wishes.map((wish, idx) => (
            <li
              key={wish.id}
              className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-start justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 break-words">
                  {idx + 1}. {wish.title}
                </p>
                {wish.description && <p className="text-xs text-slate-600 break-words">{wish.description}</p>}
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
              {editable && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleDelete(wish.id)}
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

      {editable && wishes.length < MAX_WISHES && (
        <form onSubmit={handleAdd} className="space-y-3 border-t border-slate-100 pt-4">
          <Field
            id="wish-title"
            label="Nuevo deseo"
            requiredMark
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Libro de fotografía o taza térmica"
          />
          <Field
            id="wish-desc"
            label="Detalles (opcional)"
            maxLength={250}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Talla, color, tapa dura…"
          />
          <Field
            id="wish-url"
            label="Enlace de referencia (opcional)"
            type="url"
            maxLength={500}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://ejemplo.com/producto"
          />
          <Button type="submit" disabled={saving}>
            <Plus className="w-4 h-4" />
            {saving ? 'Guardando…' : 'Añadir deseo'}
          </Button>
        </form>
      )}
    </Card>
  );
}
