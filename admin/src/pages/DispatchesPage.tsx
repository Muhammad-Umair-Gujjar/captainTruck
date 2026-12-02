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
import { listAdminDispatches, listPendingDispatches } from '@/lib/dispatches-api';
import { formatPkrCents } from '@/lib/money';
import type { Dispatch, PageMeta } from '@/lib/types';

type Tab = 'pending' | 'all';

export function DispatchesPage() {
  const { withToken } = useAuthed();
  const [tab, setTab] = useState<Tab>('pending');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Dispatch[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void withToken((token) =>
      tab === 'pending'
        ? listPendingDispatches(token, { page, limit: 20 })
        : listAdminDispatches(token, { page, limit: 20 }),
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
        else setError('Failed to load dispatches');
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
        eyebrow="Queue"
        title="Dispatches"
        description="Review pending requests, assign a lead driver, or reject with a reason."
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
            id: 'pending',
            label: 'Pending',
            count: tab === 'pending' && meta ? meta.total : undefined,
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
            <th className="px-4 py-3 font-semibold">Customer</th>
            <th className="px-4 py-3 font-semibold">Route</th>
            <th className="px-4 py-3 font-semibold">Truck</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold">Created</th>
          </tr>
        </DataTableHead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-muted">
                Loading…
              </td>
            </tr>
          ) : items.length === 0 ? (
            <tr>
              <td colSpan={5}>
                <EmptyState
                  title={
                    tab === 'pending'
                      ? 'No pending dispatches'
                      : 'No dispatches yet'
                  }
                  description={
                    tab === 'pending'
                      ? 'New customer requests will show up here for review.'
                      : 'Create a booking from the customer app to populate this list.'
                  }
                />
              </td>
            </tr>
          ) : (
            items.map((d) => (
              <DataTableRow key={d.id}>
                <td className="px-4 py-3">
                  <Link
                    to={`/dispatches/${d.id}`}
                    className="font-semibold text-ink hover:text-orange-deep"
                  >
                    {d.customer?.fullName ?? d.customerId}
                  </Link>
                  <p className="font-mono text-xs text-muted">
                    {d.customer?.phone ?? d.customer?.email ?? ''}
                  </p>
                </td>
                <td className="max-w-xs px-4 py-3">
                  <p className="truncate">{d.pickupAddress}</p>
                  <p className="truncate text-muted">→ {d.dropoffAddress}</p>
                </td>
                <td className="px-4 py-3">
                  {d.truckType?.name ?? d.truckType?.code ?? '—'}
                  {d.truckCount > 1 ? (
                    <span className="text-muted"> ×{d.truckCount}</span>
                  ) : null}
                  {d.billBreakdown ? (
                    <p className="text-xs text-muted">
                      {formatPkrCents(d.billBreakdown.totalBillCents)}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={d.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                  {new Date(d.createdAt).toLocaleString()}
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
