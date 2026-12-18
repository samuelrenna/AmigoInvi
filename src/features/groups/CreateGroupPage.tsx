import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { Field, inputClass } from '../../components/ui/Field';
import { invokeEdgeFunction } from '../../lib/supabase';

export function CreateGroupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [participate, setParticipate] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('El nombre del sorteo es obligatorio.');
      return;
    }

    setLoading(true);
    const { data, error: fnError } = await invokeEdgeFunction<{ group_id: string }>('groups', {
      action: 'create',
      name: name.trim(),
      description: description.trim() || undefined,
      participate,
    });
    setLoading(false);

    if (fnError || !data) {
      setError(fnError || 'No se pudo crear el sorteo.');
      return;
    }
    navigate(`/groups/${data.group_id}`, { state: { justCreated: true } });
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Crear nuevo sorteo</h1>
        <p className="text-sm text-slate-600 mt-1">
          Después podrás copiar el enlace de invitación desde la página del sorteo y compartirlo.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            id="group-name"
            label="Nombre del sorteo"
            requiredMark
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Familia Navidad 2026 o Equipo Producto"
          />

          <div>
            <label htmlFor="group-description" className="block text-sm font-medium text-slate-800 mb-1">
              Descripción o notas (opcional)
            </label>
            <textarea
              id="group-description"
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Presupuesto, fecha de entrega, lugar…"
              className={inputClass}
            />
          </div>

          <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={participate}
              onChange={(e) => setParticipate(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-rose-600"
            />
            <span>
              <span className="font-medium">Participo yo también</span>
              <span className="block text-xs text-slate-500">
                Si lo desmarcas, solo organizas: no tendrás lista de deseos ni te tocará regalar.
              </span>
            </span>
          </label>

          {error && <Alert variant="error">{error}</Alert>}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Creando sorteo…' : 'Crear sorteo'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
