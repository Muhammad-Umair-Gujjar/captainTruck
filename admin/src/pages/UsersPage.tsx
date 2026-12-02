import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import {
  Alert,
  Button,
  DataTable,
  DataTableHead,
  DataTableRow,
  EmptyState,
  PageHeader,
  Pagination,
} from '@/components/ui';
import { useAuthed } from '@/hooks/useAuthed';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { listUsers, updateUserStatus } from '@/lib/users-api';
import type { AdminUser, PageMeta } from '@/lib/types';

const ROLES = [
  { id: '', label: 'All roles' },
  { id: 'CUSTOMER', label: 'Customers' },
  { id: 'DRIVER', label: 'Drivers' },
  { id: 'ADMIN', label: 'Admins' },
] as const;

export function UsersPage() {
  const { withToken } = useAuthed();
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [qDraft, setQDraft] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void withToken((token) =>
      listUsers(token, {
        page,
        limit: 20,
        role: role || undefined,
        q: q || undefined,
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
        else setError('Failed to load users');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, role, q, withToken]);

  async function toggleStatus(user: AdminUser) {
    const next = user.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
    setBusyId(user.id);
    setActionError(null);
    try {
      const updated = await withToken((token) =>
        updateUserStatus(token, user.id, next),
      );
      setItems((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u)),
      );
    } catch (err: unknown) {
      if (err instanceof ApiError) setActionError(`${err.code}: ${err.message}`);
      else if (err instanceof Error) setActionError(err.message);
      else setActionError('Status update failed');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Accounts"
        title="Users"
        description="Search accounts, enable/disable, and register drivers."
        actions={
          <Link
            to="/users/drivers/new"
            className="inline-flex items-center justify-center rounded-full bg-orange px-4 py-2.5 text-sm font-semibold text-white shadow-soft hover:bg-orange-deep"
          >
            Create driver
          </Link>
        }
      />

      <div className="mt-6 flex flex-wrap gap-2">
        {ROLES.map((r) => (
          <button
            key={r.id || 'all'}
            type="button"
            onClick={() => {
              setRole(r.id);
              setPage(1);
            }}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors',
              role === r.id
                ? 'border-orange bg-orange-soft text-orange-deep'
                : 'border-line bg-panel text-muted hover:text-ink',
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(qDraft.trim());
          setPage(1);
        }}
      >
        <input
          value={qDraft}
          onChange={(e) => setQDraft(e.target.value)}
          placeholder="Search name, email, phone…"
          className="min-w-[220px] flex-1 rounded-xl border border-line bg-panel px-3 py-2.5 text-sm outline-none focus:border-orange"
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {error ? (
        <Alert tone="danger" className="mt-4">
          {error}
        </Alert>
      ) : null}
      {actionError ? (
        <Alert tone="danger" className="mt-2">
          {actionError}
        </Alert>
      ) : null}

      <DataTable className="mt-4">
        <DataTableHead>
          <tr>
            <th className="px-4 py-3 font-semibold">Name</th>
            <th className="px-4 py-3 font-semibold">Role</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold">Details</th>
            <th className="px-4 py-3 font-semibold">Actions</th>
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
                  title="No users match"
                  description="Try another role filter or search query."
                />
              </td>
            </tr>
          ) : (
            items.map((u) => (
              <DataTableRow key={u.id}>
                <td className="px-4 py-3">
                  <Link
                    to={`/users/${u.id}`}
                    className="font-semibold text-ink hover:text-orange-deep"
                  >
                    {u.fullName}
                  </Link>
                  <p className="font-mono text-xs text-muted">{u.email}</p>
                </td>
                <td className="px-4 py-3 capitalize">{u.role.toLowerCase()}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={u.status} />
                </td>
                <td className="px-4 py-3 text-xs text-muted">
                  {u.phone ?? '—'}
                  {u.driverProfile?.vehiclePlate
                    ? ` · ${u.driverProfile.vehiclePlate}`
                    : ''}
                  {u.role === 'DRIVER' && u.driverProfile
                    ? u.driverProfile.isAvailable
                      ? ' · available'
                      : ' · busy'
                    : ''}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => void toggleStatus(u)}
                    className="text-xs font-semibold text-orange-deep hover:underline disabled:opacity-50"
                  >
                    {busyId === u.id
                      ? '…'
                      : u.status === 'ACTIVE'
                        ? 'Disable'
                        : 'Enable'}
                  </button>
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
      {meta && meta.totalPages > 1 ? (
        <p className="mt-1 text-xs text-muted">{meta.total} total</p>
      ) : null}
    </div>
  );
}
