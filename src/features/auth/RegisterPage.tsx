import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { Field } from '../../components/ui/Field';
import { useAuth } from '../../lib/auth';
import { getPendingInvite, safeNextPath } from '../../lib/utils';

const MIN_PASSWORD = 8;

export function RegisterPage() {
  const { session, loading, signUp } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const pendingInvite = getPendingInvite();
  const next = safeNextPath(params.get('next'), pendingInvite ? `/join/${pendingInvite}` : '/dashboard');

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && session) return <Navigate to={next} replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError('Indica tu nombre.');
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`);
      return;
    }
    setSubmitting(true);
    const { error: authError } = await signUp(email, password, displayName);
    setSubmitting(false);
    if (authError) {
      setError(authError);
      return;
    }
    navigate(next, { replace: true });
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Crear cuenta</h1>
        <p className="text-sm text-slate-600 mt-1">
          Con tu cuenta puedes crear sorteos, unirte a los de otras personas e invitar a quien quieras.
        </p>
      </div>

      {pendingInvite && (
        <Alert variant="info">Al terminar el registro te uniremos automáticamente al sorteo al que te han invitado.</Alert>
      )}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            id="register-name"
            label="Tu nombre"
            requiredMark
            required
            maxLength={60}
            autoComplete="name"
            placeholder="Ej. Lucía"
            hint="Es el nombre que verán los demás participantes."
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <Field
            id="register-email"
            label="Email"
            requiredMark
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field
            id="register-password"
            label="Contraseña"
            requiredMark
            type="password"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD}
            hint={`Mínimo ${MIN_PASSWORD} caracteres.`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <Alert variant="error">{error}</Alert>}

          <Button type="submit" disabled={submitting} className="w-full">
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </Button>
        </form>
      </Card>

      <p className="text-sm text-center text-slate-600">
        ¿Ya tienes cuenta?{' '}
        <Link to={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-rose-600 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}
