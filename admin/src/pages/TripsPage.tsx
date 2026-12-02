import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import {
  Alert,
  DataTable,
  DataTableHead,
  DataTableRow,
  EmptyState,
  PageHeader,
  Pagination,
  Tabs,
} from '@/components/ui';
import { useAuthed } from '@/hooks/useAuthed';
import { ApiError } from '@/lib/api';
import { listAdminTrips } from '@/lib/trips-api';
import type { PageMeta, Trip } from '@/lib/types';

type Tab = 'active' | 'all';

export function TripsPage() {
  const { withToken } = useAuthed();
  const [tab, setTab] = useState<Tab>('active');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Trip[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void withToken((token) =>
      listAdminTrips(token, {
        page,
        limit: 20,
        activeOnly: tab === 'active' ? true : undefined,
      }),
    )
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setMeta(data.meta);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError) setError(`${err.code}: ${err.message}`);
        else if (err instanceof Error) setError(err.message);
        else setError('Failed to load trips');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, tab, withToken]);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Live ops"
        title="Trips"
        description="Active assignments and live GPS on OpenStreetMap."
      />

      <Tabs
        className="mt-6"
        value={tab}
        onChange={(id) => {
          setTab(id as Tab);
          setPage(1);
        }}
        items={[
          {
            id: 'active',
            label: 'Active',
            count: tab === 'active' && meta ? meta.total : undefined,
          },
          { id: 'all', label: 'All' },
        ]}
      />

      {error ? (
        <Alert tone="danger" className="mt-4">
          {error}
        </Alert>
      ) : null}

      <DataTable className="mt-4">
        <DataTableHead>
          <tr>
            <th className="px-4 py-3 font-semibold">Driver</th>
            <th className="px-4 py-3 font-semibold">Customer / route</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold">Started</th>
          </tr>
        </DataTableHead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={4} className="px-4 py-10 text-center text-muted">
                Loading…
              </td>
            </tr>
          ) : items.length === 0 ? (
            <tr>
              <td colSpan={4}>
                <EmptyState
                  title={tab === 'active' ? 'No active trips' : 'No trips yet'}
                  description={
                    tab === 'active'
                      ? 'Assigned trips in progress will appear here for live tracking.'
                      : 'Approve a dispatch and assign a driver to create a trip.'
                  }
                />
              </td>
            </tr>
          ) : (
            items.map((t) => (
              <DataTableRow key={t.id}>
                <td className="px-4 py-3">
                  <Link
                    to={`/trips/${t.id}`}
                    className="font-semibold text-ink hover:text-orange-deep"
                  >
                    {t.driver?.fullName ?? t.driverId}
                  </Link>
                  <p className="font-mono text-xs text-muted">
                    {t.driver?.driverProfile?.vehiclePlate ?? ''}
                  </p>
                </td>
                <td className="max-w-xs px-4 py-3">
                  <p className="truncate">
                    {t.request?.customer?.fullName ?? '—'}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {t.request?.pickupAddress ?? ''}
                    {t.request?.dropoffAddress
                      ? ` → ${t.request.dropoffAddress}`
                      : ''}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={t.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                  {t.startedAt
                    ? new Date(t.startedAt).toLocaleString()
                    : new Date(t.createdAt).toLocaleString()}
                </td>
              </DataTableRow>
            ))
          )}
        </tbody>
      </DataTable>

      {meta ? (
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
