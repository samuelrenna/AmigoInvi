import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert } from '../../components/feedback/Alert';
import { Field } from '../../components/ui/Field';
import { useAuth } from '../../lib/auth';
import { getPendingInvite, safeNextPath } from '../../lib/utils';

export function LoginPage() {
  const { session, loading, signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const pendingInvite = getPendingInvite();
  const next = safeNextPath(params.get('next'), pendingInvite ? `/join/${pendingInvite}` : '/dashboard');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && session) return <Navigate to={next} replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error: authError } = await signIn(email, password);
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
        <h1 className="text-2xl font-bold text-slate-900">Iniciar sesión</h1>
        <p className="text-sm text-slate-600 mt-1">Entra para ver tus sorteos, tus deseos y tu resultado.</p>
      </div>

      {pendingInvite && (
        <Alert variant="info">Inicia sesión y te uniremos al sorteo al que te han invitado.</Alert>
      )}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            id="login-email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field
            id="login-password"
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <Alert variant="error">{error}</Alert>}

          <Button type="submit" disabled={submitting} className="w-full">
            <LogIn className="w-4 h-4" />
            {submitting ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
      </Card>

      <p className="text-sm text-center text-slate-600">
        ¿No tienes cuenta?{' '}
        <Link to={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-rose-600 hover:underline">
          Crea una gratis
        </Link>
      </p>
    </div>
  );
}
