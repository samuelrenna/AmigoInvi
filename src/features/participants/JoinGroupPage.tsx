import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Gift, LogIn, UserPlus } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { Field } from '../../components/ui/Field';
import { invokeEdgeFunction } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { setPendingInvite } from '../../lib/utils';
import type { InvitePreview } from '../../types/database';
import { StatusBadge } from '../groups/StatusBadge';

interface JoinResponse {
  group_id: string;
  already_member: boolean;
}

export function JoinGroupPage() {
  const { inviteToken = '' } = useParams<{ inviteToken: string }>();
  const { session, loading: authLoading, displayName: profileName } = useAuth();
  const navigate = useNavigate();

  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [needsOtherName, setNeedsOtherName] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customNameTried, setCustomNameTried] = useState(false);
  const autoJoinTried = useRef(false);

  const joinUrl = `/join/${inviteToken}`;

  // Vista previa: funciona con y sin sesión
  useEffect(() => {
    if (authLoading) return;
    let active = true;
    invokeEdgeFunction<InvitePreview>('invites', { action: 'preview', invite_token: inviteToken }).then(
      ({ data, error }) => {
        if (!active) return;
        if (error || !data) {
          setPreviewError(error || 'No se pudo abrir la invitación.');
          return;
        }
        setPreview(data);
      }
    );
    return () => {
      active = false;
    };
  }, [inviteToken, authLoading, session?.user.id]);

  const join = useCallback(
    async (displayName?: string) => {
      setJoining(true);
      setJoinError(null);
      const { data, error, code } = await invokeEdgeFunction<JoinResponse>('invites', {
        action: 'join',
        invite_token: inviteToken,
        ...(displayName ? { display_name: displayName } : {}),
      });
      setJoining(false);
      if (error || !data) {
        if (code === 'NAME_TAKEN') setNeedsOtherName(true);
        setJoinError(error || 'No se pudo completar la inscripción.');
        return;
      }
      setPendingInvite(null);
      navigate(`/groups/${data.group_id}`, { replace: true, state: { justJoined: !data.already_member } });
    },
    [inviteToken, navigate]
  );

  // Ya es miembro (u organizador): directo al sorteo.
  // Con sesión y sorteo abierto: unirse automáticamente con el nombre del perfil.
  useEffect(() => {
    if (!preview || !session) return;
    if ((preview.is_member || preview.is_owner) && preview.group_id) {
      setPendingInvite(null);
      navigate(`/groups/${preview.group_id}`, { replace: true });
      return;
    }
    if (preview.status === 'OPEN' && !autoJoinTried.current) {
      autoJoinTried.current = true;
      void join();
    }
  }, [preview, session, navigate, join]);

  // Sin sesión: recordar la invitación para recuperarla tras registrarse
  useEffect(() => {
    if (!authLoading && !session && preview?.status === 'OPEN') setPendingInvite(inviteToken);
  }, [authLoading, session, preview?.status, inviteToken]);

  function handleCustomName(e: FormEvent) {
    e.preventDefault();
    if (!customName.trim()) return;
    setCustomNameTried(true);
    void join(customName.trim());
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Invitación a un sorteo</h1>
      </div>

      {previewError && (
        <Alert variant="error" title="No se pudo abrir la invitación">
          {previewError} Pide a quien organiza el sorteo que te envíe el enlace actualizado.
        </Alert>
      )}

      {!preview && !previewError && <p className="text-sm text-slate-500">Cargando invitación…</p>}

      {preview && (
        <Card className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">{preview.group_name}</h2>
                <p className="text-sm text-slate-600">
                  Organiza <strong>{preview.owner_name}</strong> · {preview.participant_count}{' '}
                  {preview.participant_count === 1 ? 'participante' : 'participantes'}
                </p>
              </div>
            </div>
            <StatusBadge status={preview.status} />
          </div>
          {preview.group_description && <p className="text-sm text-slate-600">{preview.group_description}</p>}
        </Card>
      )}

      {preview && preview.status !== 'OPEN' && !preview.is_member && (
        <Alert variant="warning">
          Las inscripciones de este sorteo ya no están abiertas, así que no es posible unirse.
        </Alert>
      )}

      {preview && preview.status === 'OPEN' && !session && !authLoading && (
        <Card className="space-y-3">
          <p className="text-sm text-slate-700">
            Para unirte necesitas una cuenta. Al crearla (o al iniciar sesión) te añadiremos a este sorteo
            automáticamente.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link to={`/register?next=${encodeURIComponent(joinUrl)}`} className="flex-1">
              <Button className="w-full">
                <UserPlus className="w-4 h-4" />
                Crear cuenta y unirme
              </Button>
            </Link>
            <Link to={`/login?next=${encodeURIComponent(joinUrl)}`} className="flex-1">
              <Button variant="secondary" className="w-full">
                <LogIn className="w-4 h-4" />
                Ya tengo cuenta
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {session && joining && <p className="text-sm text-slate-500">Uniéndote al sorteo…</p>}

      {session && joinError && !needsOtherName && <Alert variant="error">{joinError}</Alert>}

      {session && needsOtherName && (
        <Card>
          <form onSubmit={handleCustomName} className="space-y-4">
            {customNameTried && joinError ? (
              <Alert variant="error">{joinError}</Alert>
            ) : (
              <Alert variant="warning">
                Ya hay alguien llamado «{profileName}» en este sorteo. Elige cómo quieres que te vean aquí.
              </Alert>
            )}
            <Field
              id="join-custom-name"
              label="Nombre visible en este sorteo"
              requiredMark
              required
              maxLength={60}
              placeholder="Ej. Lucía G."
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
            />
            <Button type="submit" disabled={joining} className="w-full">
              {joining ? 'Uniéndote…' : 'Unirme con este nombre'}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
