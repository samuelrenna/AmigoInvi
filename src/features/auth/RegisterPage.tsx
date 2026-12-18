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

// Mismos requisitos que tiene configurados Supabase Auth (Password requirements):
// minúscula, mayúscula, número y uno de estos símbolos.
const PASSWORD_RULES: { label: string; test: (p: string) => boolean }[] = [
  { label: `${MIN_PASSWORD} caracteres o más`, test: (p) => p.length >= MIN_PASSWORD },
  { label: 'una minúscula', test: (p) => /[a-z]/.test(p) },
  { label: 'una mayúscula', test: (p) => /[A-Z]/.test(p) },
  { label: 'un número', test: (p) => /[0-9]/.test(p) },
  { label: 'un símbolo (por ejemplo ! ? @ # $ % * . -)', test: (p) => /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/.test(p) },
];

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
    const missing = PASSWORD_RULES.filter((r) => !r.test(password)).map((r) => r.label);
    if (missing.length > 0) {
      setError(`A la contraseña le falta: ${missing.join(', ')}.`);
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <ul className="-mt-2 space-y-0.5 text-xs" aria-label="Requisitos de la contraseña">
            {PASSWORD_RULES.map((rule) => {
              const ok = rule.test(password);
              return (
                <li key={rule.label} className={ok ? 'text-emerald-700' : 'text-slate-500'}>
                  {ok ? '✓' : '•'} {rule.label}
                </li>
              );
            })}
          </ul>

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
