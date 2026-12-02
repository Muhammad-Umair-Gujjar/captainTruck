import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Card, PageHeader } from '@/components/ui';
import { useAuthed } from '@/hooks/useAuthed';
import { ApiError, fetchHealth, type HealthData } from '@/lib/api';
import { cn } from '@/lib/cn';
import { API_URL, MISSING_PROD_API_URL } from '@/lib/config';
import { listPendingDispatches } from '@/lib/dispatches-api';
import { listAdminTrips } from '@/lib/trips-api';

type Shortcut = {
  to: string;
  title: string;
  hint: string;
  tone: 'orange' | 'blue' | 'navy' | 'green' | 'amber';
};

const shortcuts: Shortcut[] = [
  {
    to: '/dispatches',
    title: 'Dispatches',
    hint: 'Approve, assign drivers, or reject requests.',
    tone: 'orange',
  },
  {
    to: '/trips',
    title: 'Trips',
    hint: 'Track GPS and trip status updates.',
    tone: 'blue',
  },
  {
    to: '/users',
    title: 'Users & drivers',
    hint: 'Enable/disable accounts or create drivers.',
    tone: 'navy',
  },
  {
    to: '/truck-types',
    title: 'Truck types',
    hint: 'Catalog and base rate history.',
    tone: 'amber',
  },
  {
    to: '/commissions',
    title: 'Commissions',
    hint: 'Ledger, by-driver summary, confirm received.',
    tone: 'green',
  },
];

const toneClass: Record<Shortcut['tone'], string> = {
  orange: 'bg-orange-soft text-orange-deep',
  blue: 'bg-blue-soft text-blue',
  navy: 'bg-navy text-white',
  amber: 'bg-amber-soft text-amber',
  green: 'bg-green-soft text-green',
};

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}

export function DashboardPage() {
  const { withToken } = useAuthed();
  const [health, setHealth] = useState<HealthData | null>(null);
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [activeTrips, setActiveTrips] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  useEffect(() => {
    const ac = new AbortController();
    setHealthLoading(true);
    fetchHealth(ac.signal)
      .then((data) => {
        setHealth(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (isAbortError(err)) return;
        if (err instanceof ApiError) setError(`${err.code}: ${err.message}`);
        else if (err instanceof Error) setError(err.message);
        else setError('Health check failed');
      })
      .finally(() => {
        if (!ac.signal.aborted) setHealthLoading(false);
      });

    void withToken((token) =>
      Promise.all([
        listPendingDispatches(token, { page: 1, limit: 1 }),
        listAdminTrips(token, { page: 1, limit: 1, activeOnly: true }),
      ]),
    )
      .then(([pending, trips]) => {
        setPendingCount(pending.meta.total);
        setActiveTrips(trips.meta.total);
      })
      .catch(() => {
        setPendingCount(null);
        setActiveTrips(null);
      });

    return () => ac.abort();
  }, [withToken]);

  const healthOk = health?.status?.toLowerCase() === 'ok';

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Ops snapshot — queue depth, live trips, and API health."
      />

      {MISSING_PROD_API_URL ? (
        <Alert tone="danger" className="mt-6">
          Production build is missing{' '}
          <code className="font-mono">VITE_API_URL</code>. Set it (and{' '}
          <code className="font-mono">VITE_SOCKET_URL</code>) on Vercel and
          redeploy.
        </Alert>
      ) : null}

      <section className="mt-6 grid gap-3 sm:grid-cols-2">
        <Card className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Pending review
            </p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-ink">
              {pendingCount ?? '—'}
            </p>
            <p className="mt-1 text-sm text-muted">Dispatch requests waiting</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-soft text-sm font-extrabold text-orange-deep">
            Q
          </div>
        </Card>
        <Card className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Active trips
            </p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-ink">
              {activeTrips ?? '—'}
            </p>
            <p className="mt-1 text-sm text-muted">Live GPS / in progress</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-soft text-sm font-extrabold text-blue">
            L
          </div>
        </Card>
      </section>

      <Card className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-ink">API health</h3>
            <span
              className={cn(
                'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                healthLoading
                  ? 'border-line bg-canvas text-muted'
                  : error
                    ? 'border-danger/25 bg-orange-soft text-danger'
                    : healthOk
                      ? 'border-green/25 bg-green-soft text-green'
                      : 'border-amber/25 bg-amber-soft text-amber',
              )}
            >
              {healthLoading
                ? 'Checking…'
                : error
                  ? 'Unreachable'
                  : (health?.status ?? 'Unknown')}
            </span>
          </div>
          <p className="mt-1 truncate font-mono text-xs text-muted">
            {API_URL || '(same-origin / Vite proxy)'} → /api/v1/health
          </p>
        </div>
        {error ? (
          <p className="text-sm text-danger sm:text-right">{error}</p>
        ) : health ? (
          <dl className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-xs text-muted">Database</dt>
              <dd className="font-semibold text-ink">
                {health.database ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Uptime</dt>
              <dd className="font-mono font-semibold text-ink">
                {health.uptimeSeconds != null
                  ? `${health.uptimeSeconds}s`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Build</dt>
              <dd className="font-mono font-semibold text-ink">
                {health.phase ?? '—'}
              </dd>
            </div>
          </dl>
        ) : null}
      </Card>

      <section className="mt-6">
        <h3 className="text-sm font-semibold text-ink">Shortcuts</h3>
        <p className="mt-1 text-sm text-muted">Jump into the main ops queues.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((s) => {
            const metric =
              s.to === '/dispatches'
                ? pendingCount
                : s.to === '/trips'
                  ? activeTrips
                  : null;
            return (
              <Link
                key={s.to}
                to={s.to}
                className="group rounded-2xl border border-line bg-panel p-5 shadow-card transition-colors hover:border-orange/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-semibold text-ink group-hover:text-orange-deep">
                      {s.title}
                    </h4>
                    <p className="mt-1 text-sm text-muted">{s.hint}</p>
                  </div>
                  <span
                    className={cn(
                      'inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-sm font-bold',
                      toneClass[s.tone],
                    )}
                  >
                    {metric == null ? '→' : metric}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
