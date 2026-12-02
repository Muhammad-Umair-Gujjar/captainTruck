import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import {
  Alert,
  Button,
  Card,
  Field,
  PageHeader,
  SelectField,
  TextAreaField,
} from '@/components/ui';
import { useAuthed } from '@/hooks/useAuthed';
import { ApiError } from '@/lib/api';
import {
  approveDispatch,
  getDispatch,
  listDrivers,
  rejectDispatch,
} from '@/lib/dispatches-api';
import { formatKm, formatMinutes, formatPkrCents } from '@/lib/money';
import type { Dispatch, DriverUser } from '@/lib/types';

export function DispatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { withToken } = useAuthed();
  const [dispatch, setDispatch] = useState<Dispatch | null>(null);
  const [drivers, setDrivers] = useState<DriverUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [driverId, setDriverId] = useState('');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    void withToken(async (token) => {
      const [d, drv] = await Promise.all([
        getDispatch(token, id),
        listDrivers(token),
      ]);
      return { d, drv };
    })
      .then(({ d, drv }) => {
        if (cancelled) return;
        setDispatch(d);
        setDrivers(drv.items);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError) setError(`${err.code}: ${err.message}`);
        else if (err instanceof Error) setError(err.message);
        else setError('Failed to load dispatch');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, withToken]);

  const canDecide =
    dispatch?.status === 'PENDING_ADMIN' ||
    dispatch?.status === 'APPROVED_ASSIGNED';

  async function onApprove(e: FormEvent) {
    e.preventDefault();
    if (!id || !driverId) return;
    setBusy('approve');
    setActionError(null);
    try {
      const updated = await withToken(async (token) => {
        const next = await approveDispatch(token, id, {
          driverId,
          note: note.trim() || undefined,
        });
        const drv = await listDrivers(token);
        return { next, drv };
      });
      setDispatch(updated.next);
      setDrivers(updated.drv.items);
      setDriverId('');
      setNote('');
    } catch (err: unknown) {
      if (err instanceof ApiError) setActionError(`${err.code}: ${err.message}`);
      else if (err instanceof Error) setActionError(err.message);
      else setActionError('Approve failed');
    } finally {
      setBusy(null);
    }
  }

  async function onReject(e: FormEvent) {
    e.preventDefault();
    if (!id) return;
    setBusy('reject');
    setActionError(null);
    try {
      const updated = await withToken((token) =>
        rejectDispatch(token, id, reason.trim()),
      );
      setDispatch(updated);
    } catch (err: unknown) {
      if (err instanceof ApiError) setActionError(`${err.code}: ${err.message}`);
      else if (err instanceof Error) setActionError(err.message);
      else setActionError('Reject failed');
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-muted">Loading dispatch…</p>
    );
  }
  if (error || !dispatch) {
    return (
      <div className="mx-auto max-w-4xl">
        <Link
          to="/dispatches"
          className="text-sm font-semibold text-orange-deep hover:underline"
        >
          ← Dispatches
        </Link>
        <Alert tone="danger" className="mt-4">
          {error ?? 'Not found'}
        </Alert>
      </div>
    );
  }

  const selected = dispatch.routeOptions?.find((r) => r.isSelected);
  const bill = dispatch.billBreakdown;
  const availableDrivers = drivers.filter(
    (d) => d.status === 'ACTIVE' && d.driverProfile?.isAvailable === true,
  );

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        to="/dispatches"
        className="text-sm font-semibold text-orange-deep hover:underline"
      >
        ← Dispatches
      </Link>

      <PageHeader
        className="mt-3"
        title="Dispatch"
        description={dispatch.id}
        actions={<StatusBadge status={dispatch.status} />}
      />

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <h3 className="text-sm font-semibold text-ink">Customer</h3>
          <p className="mt-2 font-semibold">
            {dispatch.customer?.fullName ?? '—'}
          </p>
          <p className="text-sm text-muted">{dispatch.customer?.email}</p>
          <p className="text-sm text-muted">{dispatch.customer?.phone ?? ''}</p>
        </Card>
        <Card>
          <h3 className="text-sm font-semibold text-ink">Truck</h3>
          <p className="mt-2 font-semibold">
            {dispatch.truckType?.name ?? dispatch.truckType?.code ?? '—'}
          </p>
          <p className="text-sm text-muted">
            Count {dispatch.truckCount}
            {dispatch.truckCount > 1
              ? ' — one lead driver (FYP policy)'
              : ''}
          </p>
          <p className="text-sm text-muted">
            Payment {dispatch.paymentMethod.replace(/_/g, ' ').toLowerCase()}
          </p>
        </Card>
      </div>

      <Card className="mt-4">
        <h3 className="text-sm font-semibold text-ink">Route</h3>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Pickup
            </dt>
            <dd className="mt-1">{dispatch.pickupAddress}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Dropoff
            </dt>
            <dd className="mt-1">{dispatch.dropoffAddress}</dd>
          </div>
        </dl>
        {selected ? (
          <p className="mt-3 text-sm text-muted">
            Selected: {formatKm(selected.distanceMeters)}
            {selected.durationSeconds != null
              ? ` · ${formatMinutes(selected.durationSeconds)}`
              : ''}
            {' · '}AI cost {formatPkrCents(selected.aiCostCents)}
          </p>
        ) : (
          <p className="mt-3 text-sm text-muted">No selected route.</p>
        )}
        {dispatch.notes ? (
          <p className="mt-3 text-sm">
            <span className="text-muted">Notes: </span>
            {dispatch.notes}
          </p>
        ) : null}
      </Card>

      {bill ? (
        <Card className="mt-4">
          <h3 className="text-sm font-semibold text-ink">Bill (server)</h3>
          {bill.flaggedOutlier ? (
            <Alert tone="warning" className="mt-3">
              AI cost flagged as outlier vs distance — review before assign.
            </Alert>
          ) : null}
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted">Locked base</dt>
              <dd className="font-mono font-semibold">
                {formatPkrCents(bill.lockedBaseRateCents)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">AI trip</dt>
              <dd className="font-mono font-semibold">
                {formatPkrCents(bill.aiTripCostCents)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Per truck</dt>
              <dd className="font-mono font-semibold">
                {formatPkrCents(bill.perTruckCents)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Total</dt>
              <dd className="font-semibold text-orange-deep">
                {formatPkrCents(bill.totalBillCents)}
              </dd>
            </div>
          </dl>
        </Card>
      ) : null}

      {dispatch.trip ? (
        <Card className="mt-4">
          <h3 className="text-sm font-semibold text-ink">Assignment</h3>
          <p className="mt-2 text-sm">
            {dispatch.trip.driver?.fullName ?? dispatch.trip.driverId} ·{' '}
            <Link
              to={`/trips/${dispatch.trip.id}`}
              className="font-mono text-xs font-semibold text-orange-deep hover:underline"
            >
              {dispatch.trip.id}
            </Link>
          </p>
          <p className="text-sm text-muted">
            Trip status {dispatch.trip.status.replace(/_/g, ' ').toLowerCase()}
            {dispatch.trip.driver?.driverProfile?.vehiclePlate
              ? ` · ${dispatch.trip.driver.driverProfile.vehiclePlate}`
              : ''}
          </p>
        </Card>
      ) : null}

      {dispatch.rejectionReason ? (
        <Alert tone="danger" className="mt-4">
          Rejection reason: {dispatch.rejectionReason}
        </Alert>
      ) : null}

      {canDecide ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {dispatch.status === 'PENDING_ADMIN' ? (
            <Card>
              <form onSubmit={onApprove} className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-ink">
                  Approve & assign
                </h3>
                <SelectField
                  label="Lead driver"
                  required
                  value={driverId}
                  onChange={(e) => setDriverId(e.target.value)}
                >
                  <option value="">Select driver…</option>
                  {availableDrivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName}
                      {d.driverProfile?.vehiclePlate
                        ? ` · ${d.driverProfile.vehiclePlate}`
                        : ''}
                      {d.driverProfile?.isAvailable === false ? ' (busy)' : ''}
                    </option>
                  ))}
                </SelectField>
                {availableDrivers.length === 0 ? (
                  <p className="text-xs text-muted">
                    No available active drivers. Create one in Users.
                  </p>
                ) : null}
                <Field
                  label="Note (optional)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={500}
                />
                <Button
                  type="submit"
                  disabled={busy !== null || !driverId}
                  loading={busy === 'approve'}
                  loadingLabel="Assigning…"
                >
                  Approve & assign
                </Button>
              </form>
            </Card>
          ) : (
            <Card>
              <p className="text-sm text-muted">
                Already assigned. Reject below to unassign.
              </p>
            </Card>
          )}

          <Card>
            <form onSubmit={onReject} className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-ink">Reject</h3>
              <TextAreaField
                label="Reason (min 3 characters)"
                required
                minLength={3}
                maxLength={500}
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              <Button
                type="submit"
                variant="danger"
                disabled={busy !== null || reason.trim().length < 3}
                loading={busy === 'reject'}
                loadingLabel="Rejecting…"
              >
                Reject dispatch
              </Button>
            </form>
          </Card>
        </div>
      ) : null}

      {actionError ? (
        <Alert tone="danger" className="mt-4">
          {actionError}
        </Alert>
      ) : null}
    </div>
  );
}
