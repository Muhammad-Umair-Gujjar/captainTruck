import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { TripMap } from '@/components/TripMap';
import { Alert, Card, PageHeader } from '@/components/ui';
import { useAuthed } from '@/hooks/useAuthed';
import { useTripLive } from '@/hooks/useTripLive';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatPkrCents } from '@/lib/money';
import { getTrip } from '@/lib/trips-api';
import type { Trip } from '@/lib/types';

export function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { withToken } = useAuthed();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    void withToken((token) => getTrip(token, id))
      .then((data) => {
        if (!cancelled) setTrip(data);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError) setError(`${err.code}: ${err.message}`);
        else if (err instanceof Error) setError(err.message);
        else setError('Failed to load trip');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, withToken]);

  const live = useTripLive(id, trip?.liveLocation ?? null);
  const displayStatus = live.status ?? trip?.status ?? '';

  if (loading) {
    return <p className="text-sm text-muted">Loading trip…</p>;
  }
  if (error || !trip) {
    return (
      <div className="mx-auto max-w-5xl">
        <Link
          to="/trips"
          className="text-sm font-semibold text-orange-deep hover:underline"
        >
          ← Trips
        </Link>
        <Alert tone="danger" className="mt-4">
          {error ?? 'Not found'}
        </Alert>
      </div>
    );
  }

  const req = trip.request;
  const pickup =
    req?.pickupLat != null && req?.pickupLng != null
      ? { lat: req.pickupLat, lng: req.pickupLng }
      : null;
  const dropoff =
    req?.dropoffLat != null && req?.dropoffLng != null
      ? { lat: req.dropoffLat, lng: req.dropoffLng }
      : null;

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        to="/trips"
        className="text-sm font-semibold text-orange-deep hover:underline"
      >
        ← Trips
      </Link>

      <PageHeader
        className="mt-3"
        title="Trip"
        description={trip.id}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {displayStatus ? <StatusBadge status={displayStatus} /> : null}
            <span
              className={cn(
                'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                live.connected
                  ? 'border-green/25 bg-green-soft text-green'
                  : 'border-line bg-canvas text-muted',
              )}
            >
              {live.connected ? 'Live' : 'Offline'}
            </span>
          </div>
        }
      />

      {live.error ? (
        <Alert tone="danger" className="mt-4">
          {live.error}
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <h3 className="text-sm font-semibold text-ink">Driver</h3>
          <p className="mt-2 font-semibold">
            {trip.driver?.fullName ?? trip.driverId}
          </p>
          <p className="text-sm text-muted">{trip.driver?.phone ?? ''}</p>
          <p className="font-mono text-sm text-muted">
            {trip.driver?.driverProfile?.vehiclePlate ?? ''}
          </p>
        </Card>
        <Card>
          <h3 className="text-sm font-semibold text-ink">Customer</h3>
          <p className="mt-2 font-semibold">{req?.customer?.fullName ?? '—'}</p>
          <p className="text-sm text-muted">{req?.customer?.phone ?? ''}</p>
          <Link
            to={`/dispatches/${trip.requestId}`}
            className="mt-3 inline-block text-sm font-semibold text-orange-deep hover:underline"
          >
            Open dispatch
          </Link>
        </Card>
      </div>

      <Card className="mt-4">
        <h3 className="text-sm font-semibold text-ink">Route</h3>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Pickup
            </dt>
            <dd className="mt-1">{req?.pickupAddress ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Dropoff
            </dt>
            <dd className="mt-1">{req?.dropoffAddress ?? '—'}</dd>
          </div>
        </dl>
        {trip.finalBillCents != null ? (
          <p className="mt-3 text-sm">
            Final bill{' '}
            <span className="font-semibold text-orange-deep">
              {formatPkrCents(trip.finalBillCents)}
            </span>
          </p>
        ) : null}
      </Card>

      <Card className="mt-4" padded={false}>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-ink">Live map (OSM)</h3>
            <p className="mt-0.5 text-xs text-muted">
              Socket.IO GPS overlay · same realtime wiring
            </p>
          </div>
          {live.location ? (
            <p className="font-mono text-xs text-muted">
              {live.location.lat.toFixed(5)}, {live.location.lng.toFixed(5)}
              {live.location.stale ? ' · stale' : ''}
              {live.location.sealed ? ' · sealed' : ''}
              {' · '}
              {new Date(live.location.updatedAt).toLocaleTimeString()}
            </p>
          ) : (
            <p className="text-xs text-muted">Waiting for GPS…</p>
          )}
        </div>
        <TripMap
          pickup={pickup}
          dropoff={dropoff}
          live={live.location}
          className="h-[420px] w-full overflow-hidden rounded-b-2xl"
        />
      </Card>
    </div>
  );
}
