import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { Alert, Button, Card, PageHeader } from '@/components/ui';
import { useAuthed } from '@/hooks/useAuthed';
import { ApiError } from '@/lib/api';
import { getUser, updateUserStatus } from '@/lib/users-api';
import type { AdminUser } from '@/lib/types';

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { withToken } = useAuthed();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    void withToken((token) => getUser(token, id))
      .then((data) => {
        if (!cancelled) setUser(data);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError) setError(`${err.code}: ${err.message}`);
        else if (err instanceof Error) setError(err.message);
        else setError('Failed to load user');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, withToken]);

  async function toggleStatus() {
    if (!user) return;
    const next = user.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
    setBusy(true);
    setActionError(null);
    try {
      const updated = await withToken((token) =>
        updateUserStatus(token, user.id, next),
      );
      setUser(updated);
    } catch (err: unknown) {
      if (err instanceof ApiError) setActionError(`${err.code}: ${err.message}`);
      else if (err instanceof Error) setActionError(err.message);
      else setActionError('Status update failed');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted">Loading user…</p>;
  }
  if (error || !user) {
    return (
      <div className="mx-auto max-w-2xl">
        <Link
          to="/users"
          className="text-sm font-semibold text-orange-deep hover:underline"
        >
          ← Users
        </Link>
        <Alert tone="danger" className="mt-4">
          {error ?? 'Not found'}
        </Alert>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to="/users"
        className="text-sm font-semibold text-orange-deep hover:underline"
      >
        ← Users
      </Link>

      <PageHeader
        className="mt-3"
        title={user.fullName}
        description={user.id}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={user.status} />
            <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-xs font-semibold capitalize text-muted">
              {user.role.toLowerCase()}
            </span>
          </div>
        }
      />

      <Card className="mt-6 text-sm">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Email
            </dt>
            <dd className="mt-1 font-mono">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Phone
            </dt>
            <dd className="mt-1">{user.phone ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Created
            </dt>
            <dd className="mt-1">{new Date(user.createdAt).toLocaleString()}</dd>
          </div>
        </dl>
      </Card>

      {user.driverProfile ? (
        <Card className="mt-4 text-sm">
          <h3 className="font-semibold text-ink">Driver profile</h3>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Plate</dt>
              <dd className="font-semibold">
                {user.driverProfile.vehiclePlate ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">License</dt>
              <dd className="font-semibold">
                {user.driverProfile.licenseNumber ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Availability</dt>
              <dd className="font-semibold">
                {user.driverProfile.isAvailable
                  ? 'Available'
                  : 'Busy / unavailable'}
              </dd>
            </div>
            {user.driverProfile.adminNotes ? (
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted">Admin notes</dt>
                <dd>{user.driverProfile.adminNotes}</dd>
              </div>
            ) : null}
          </dl>
        </Card>
      ) : null}

      <div className="mt-6">
        <Button
          type="button"
          variant={user.status === 'ACTIVE' ? 'danger' : 'primary'}
          disabled={busy}
          loading={busy}
          loadingLabel="Updating…"
          onClick={() => void toggleStatus()}
        >
          {user.status === 'ACTIVE' ? 'Disable account' : 'Enable account'}
        </Button>
        {actionError ? (
          <Alert tone="danger" className="mt-3">
            {actionError}
          </Alert>
        ) : null}
        <p className="mt-2 text-xs text-muted">
          Last active admin cannot be disabled (USER_005). Drivers with active
          trips cannot be disabled (USER_006).
        </p>
      </div>
    </div>
  );
}
