import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ban, Check, Copy, Lock, LockOpen, Pencil, RotateCw, Share2, ShieldAlert, Shuffle, Trash2 } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Alert } from '../../../components/feedback/Alert';
import { Field, inputClass } from '../../../components/ui/Field';
import { invokeEdgeFunction } from '../../../lib/supabase';
import { buildInviteUrl } from '../../../lib/utils';
import type { GroupAdminInfo, GroupDetail } from '../../../types/database';

type AdminAction = 'close' | 'reopen' | 'cancel' | 'delete' | 'draw' | 'regenerate_invite';

const CONFIRM_TEXT: Partial<Record<AdminAction, string>> = {
  draw: '¿Realizar el sorteo ahora? Es definitivo: no se puede repetir ni deshacer.',
  cancel: '¿Cancelar el sorteo? Nadie podrá unirse ni se realizará el sorteo.',
  delete: '¿Borrar el sorteo para siempre? Se eliminarán participantes, deseos y asignaciones. No se puede deshacer.',
  regenerate_invite: '¿Crear un enlace nuevo? El enlace actual dejará de funcionar para quien aún no se haya unido.',
};

interface Props {
  detail: GroupDetail;
  admin: GroupAdminInfo;
  onChanged: () => Promise<void>;
}

export function OrganizerPanel({ detail, admin, onChanged }: Props) {
  const navigate = useNavigate();
  const { group } = detail;
  const inviteUrl = buildInviteUrl(admin.invite_token);

  const [busy, setBusy] = useState<AdminAction | 'update' | null>(null);
  const [confirm, setConfirm] = useState<AdminAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description ?? '');

  async function run(action: AdminAction) {
    setBusy(action);
    setError(null);
    setNotice(null);
    const { data, error: fnError } = await invokeEdgeFunction<{ ok: boolean; participant_count?: number }>(
      'group-admin',
      { action, group_id: group.id }
    );
    setBusy(null);
    setConfirm(null);
    if (fnError || !data) {
      setError(fnError || 'No se pudo completar la acción.');
      return;
    }
    if (action === 'delete') {
      navigate('/dashboard', { replace: true });
      return;
    }
    const messages: Record<Exclude<AdminAction, 'delete'>, string> = {
      close: 'Inscripciones cerradas. Ya puedes realizar el sorteo.',
      reopen: 'Inscripciones reabiertas: se puede unir gente y cambiar deseos.',
      cancel: 'Sorteo cancelado.',
      draw: `Sorteo realizado para ${data.participant_count ?? detail.participant_count} participantes. Cada uno ve su resultado en su cuenta.`,
      regenerate_invite: 'Enlace nuevo creado. El anterior ya no funciona.',
    };
    setNotice(messages[action]);
    await onChanged();
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault();
    setBusy('update');
    setError(null);
    setNotice(null);
    const { error: fnError } = await invokeEdgeFunction('group-admin', {
      action: 'update',
      group_id: group.id,
      name: name.trim(),
      description: description.trim() || null,
    });
    setBusy(null);
    if (fnError) {
      setError(fnError);
      return;
    }
    setEditing(false);
    setNotice('Datos del sorteo actualizados.');
    await onChanged();
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('No se pudo copiar automáticamente; selecciona el enlace y cópialo a mano.');
    }
  }

  function actionButton(action: AdminAction, label: string, icon: ReactNode, variant: 'primary' | 'secondary' | 'danger' = 'secondary') {
    const needsConfirm = Boolean(CONFIRM_TEXT[action]);
    return (
      <Button
        variant={variant}
        size="sm"
        disabled={busy !== null}
        onClick={() => (needsConfirm ? setConfirm(action) : void run(action))}
      >
        {icon}
        {busy === action ? 'Un momento…' : label}
      </Button>
    );
  }

  const canInvite = admin.can_regenerate_invite;

  return (
    <Card className="space-y-5 border-amber-200">
      <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
        <ShieldAlert className="w-4 h-4 text-amber-600" />
        Panel del organizador
      </h2>

      {error && <Alert variant="error">{error}</Alert>}
      {notice && <Alert variant="success">{notice}</Alert>}

      {canInvite && (
        <div className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Share2 className="w-4 h-4 text-rose-600" />
            Enlace de invitación
          </p>
          <p className="text-xs text-slate-600">
            Compártelo con quienes quieras invitar. Quien no tenga cuenta podrá crearla y quedará unido a este sorteo.
            {group.status === 'CLOSED' && ' Ahora mismo las inscripciones están cerradas: el enlace no admite altas.'}
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={inviteUrl}
              onFocus={(e) => e.target.select()}
              aria-label="Enlace de invitación"
              className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-700"
            />
            <Button variant="secondary" size="sm" onClick={() => void copyInvite()}>
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
          </div>
          <div>{actionButton('regenerate_invite', 'Crear enlace nuevo', <RotateCw className="w-4 h-4" />)}</div>
        </div>
      )}

      {admin.can_edit && (
        <div className="space-y-2 border-t border-slate-100 pt-4">
          {!editing ? (
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)} disabled={busy !== null}>
              <Pencil className="w-4 h-4" />
              Editar nombre y descripción
            </Button>
          ) : (
            <form onSubmit={handleUpdate} className="space-y-3">
              <Field
                id="edit-name"
                label="Nombre del sorteo"
                requiredMark
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <div>
                <label htmlFor="edit-description" className="block text-sm font-medium text-slate-800 mb-1">
                  Descripción
                </label>
                <textarea
                  id="edit-description"
                  rows={3}
                  maxLength={500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={busy !== null}>
                  {busy === 'update' ? 'Guardando…' : 'Guardar'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditing(false);
                    setName(group.name);
                    setDescription(group.description ?? '');
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="space-y-2 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-600">
          {group.status === 'OPEN' &&
            (admin.can_close
              ? 'Cuando esté todo el mundo, cierra las inscripciones para poder hacer el sorteo.'
              : `Se necesitan al menos ${detail.min_participants} participantes para cerrar las inscripciones.`)}
          {group.status === 'CLOSED' && 'Inscripciones cerradas. Puedes realizar el sorteo o reabrirlas si falta alguien.'}
          {group.status === 'DRAWN' && 'El sorteo ya se realizó. Por privacidad, tú tampoco puedes ver quién regala a quién.'}
          {group.status === 'CANCELLED' && 'Este sorteo está cancelado.'}
        </p>
        <div className="flex flex-wrap gap-2">
          {group.status === 'OPEN' &&
            (admin.can_close ? (
              actionButton('close', 'Cerrar inscripciones', <Lock className="w-4 h-4" />, 'primary')
            ) : (
              <Button size="sm" disabled>
                <Lock className="w-4 h-4" />
                Cerrar inscripciones
              </Button>
            ))}
          {admin.can_draw && actionButton('draw', 'Realizar sorteo', <Shuffle className="w-4 h-4" />, 'primary')}
          {admin.can_reopen && actionButton('reopen', 'Reabrir inscripciones', <LockOpen className="w-4 h-4" />)}
          {admin.can_cancel && actionButton('cancel', 'Cancelar sorteo', <Ban className="w-4 h-4" />)}
          {actionButton('delete', 'Borrar sorteo', <Trash2 className="w-4 h-4" />, 'danger')}
        </div>
      </div>

      {confirm && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-3" role="alertdialog">
          <p className="text-sm font-semibold text-amber-950">{CONFIRM_TEXT[confirm]}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={confirm === 'delete' || confirm === 'cancel' ? 'danger' : 'primary'}
              disabled={busy !== null}
              onClick={() => void run(confirm)}
            >
              {busy === confirm ? 'Un momento…' : 'Sí, continuar'}
            </Button>
            <Button size="sm" variant="secondary" disabled={busy !== null} onClick={() => setConfirm(null)}>
              No
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
