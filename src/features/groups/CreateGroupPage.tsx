import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, KeyRound, Share2, ArrowRight } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { invokeEdgeFunction } from '../../lib/supabase';
import { setStoredAdminToken } from '../../lib/utils';

interface CreateGroupResponse {
  group_id: string;
  group_name: string;
  invite_url: string;
  admin_token: string;
}

export function CreateGroupPage() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreateGroupResponse | null>(null);
  const [copiedField, setCopiedField] = useState<'invite' | 'admin' | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('El nombre del grupo es obligatorio.');
      return;
    }

    setLoading(true);
    const { data, error: fnError } = await invokeEdgeFunction<
      CreateGroupResponse,
      { name: string; description?: string }
    >('create-group', {
      name: trimmedName,
      description: description.trim() || undefined,
    });
    setLoading(false);

    if (fnError || !data) {
      setError(fnError || 'No se pudo crear el grupo.');
      return;
    }

    setStoredAdminToken(data.admin_token);
    setCreated(data);
  }

  async function copyToClipboard(text: string, field: 'invite' | 'admin') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setError('No se pudo copiar automáticamente; selecciona y copia el enlace manualmente.');
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Crear nuevo sorteo</h1>
        <p className="text-sm text-slate-600 mt-1">
          Generaremos un enlace de invitación para los participantes y un acceso administrativo privado para ti.
        </p>
      </div>

      {!created ? (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="group-name" className="block text-sm font-medium text-slate-800 mb-1">
                Nombre del grupo <span className="text-rose-600">*</span>
              </label>
              <input
                id="group-name"
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Familia Navidad 2026 o Equipo Producto"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
              />
            </div>

            <div>
              <label
                htmlFor="group-description"
                className="block text-sm font-medium text-slate-800 mb-1"
              >
                Descripción o notas opcionales
              </label>
              <textarea
                id="group-description"
                rows={3}
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Información útil para el grupo (opcional)..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
              />
            </div>

            {error && <Alert variant="error">{error}</Alert>}

            <div className="pt-2">
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? 'Creando grupo...' : 'Crear sorteo'}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <div className="space-y-4">
          <Alert variant="success" title={`Grupo "${created.group_name}" creado`}>
            Guarda bien ambos accesos. El acceso administrativo se muestra como referencia principal
            ahora y no debe compartirse con los participantes.
          </Alert>

          <Card className="space-y-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-1">
                <Share2 className="w-4 h-4 text-rose-600" />
                Enlace de invitación para participantes
              </div>
              <p className="text-xs text-slate-600 mb-2">
                Compártelo con quienes vayan a participar (si quieres participar tú también, ábrelo e incorpórate como uno más).
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={created.invite_url}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-700"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => copyToClipboard(created.invite_url, 'invite')}
                >
                  {copiedField === 'invite' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedField === 'invite' ? 'Copiado' : 'Copiar'}
                </Button>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-1">
                <KeyRound className="w-4 h-4 text-amber-600" />
                Token / acceso de organizador
              </div>
              <p className="text-xs text-slate-600 mb-2">
                Ya lo hemos guardado para esta sesión en tu navegador. Consérvalo a salvo para abrir tu panel.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={created.admin_token}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-700"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => copyToClipboard(created.admin_token, 'admin')}
                >
                  {copiedField === 'admin' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedField === 'admin' ? 'Copiado' : 'Copiar'}
                </Button>
              </div>
            </div>

            <div className="pt-2">
              <Link to="/admin">
                <Button className="w-full">
                  Ir al panel del organizador
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
