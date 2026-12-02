import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { Alert, Button, Card, Field } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { MISSING_PROD_API_URL } from '@/lib/config';

export function LoginPage() {
  const { login, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname ?? '/';

  const [email, setEmail] = useState('admin@captaintruck.local');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (isAuthenticated && isAdmin) {
    return <Navigate to={from} replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Login failed');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="relative min-h-full overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-br from-navy via-navy-2 to-navy-mid"
      />
      <div
        aria-hidden
        className="absolute -top-24 -right-16 h-72 w-72 rounded-full bg-orange/25 blur-3xl"
      />
      <div
        aria-hidden
        className="absolute bottom-0 -left-20 h-80 w-80 rounded-full bg-blue/20 blur-3xl"
      />

      <div className="relative z-10 flex min-h-full items-center justify-center p-6">
        <Card className="w-full max-w-md p-8" shadow>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange text-lg font-extrabold text-white">
              CT
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                Captain Truck
              </p>
              <p className="text-sm font-semibold text-ink">Ops admin</p>
            </div>
          </div>

          <h1 className="mt-6 text-2xl font-bold tracking-tight text-ink">
            Admin sign in
          </h1>
          <p className="mt-2 text-sm text-muted">
            Dispatch, assign drivers, and monitor live trips.
          </p>

          {MISSING_PROD_API_URL ? (
            <Alert tone="danger" className="mt-4">
              Missing <code className="font-mono">VITE_API_URL</code> in this
              production build. Set Vercel env and redeploy.
            </Alert>
          ) : null}

          <form className="mt-8 flex flex-col gap-4" onSubmit={onSubmit}>
            <Field
              label="Email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
            />
            <Field
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
            />
            {error ? <Alert tone="danger">{error}</Alert> : null}
            <Button
              type="submit"
              className="mt-2 w-full"
              loading={pending}
              loadingLabel="Signing in…"
            >
              Sign in
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
