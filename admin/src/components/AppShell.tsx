import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';

const nav = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/dispatches', label: 'Dispatches' },
  { to: '/trips', label: 'Trips' },
  { to: '/users', label: 'Users' },
  { to: '/truck-types', label: 'Truck types' },
  { to: '/commissions', label: 'Commissions' },
];

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className={cn('flex items-center gap-3', compact && 'gap-2.5')}>
      <div
        className={cn(
          'flex items-center justify-center rounded-xl bg-orange font-extrabold text-white',
          compact ? 'h-9 w-9 text-sm' : 'h-10 w-10 text-base',
        )}
      >
        CT
      </div>
      <div className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
          Ops
        </p>
        <h1
          className={cn(
            'truncate font-semibold tracking-tight text-white',
            compact ? 'text-base' : 'text-lg',
          )}
        >
          Captain Truck
        </h1>
      </div>
    </div>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col gap-6 px-3 py-5">
      <div className="px-2">
        <BrandMark />
      </div>

      <nav className="flex flex-col gap-1">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                isActive
                  ? 'bg-orange text-white shadow-soft'
                  : 'text-white/70 hover:bg-white/8 hover:text-white',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 px-3 py-3">
        <p className="truncate text-sm font-semibold text-white">
          {user?.fullName}
        </p>
        <p className="truncate font-mono text-xs text-white/55">{user?.email}</p>
        <Button
          variant="secondary"
          className="mt-3 w-full border-white/15 bg-white/10 text-white hover:bg-white/15"
          onClick={() => void logout()}
        >
          Sign out
        </Button>
      </div>
    </div>
  );
}

export function AppShell() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-full">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 bg-gradient-to-b from-navy via-navy-2 to-navy-mid lg:flex lg:flex-col">
        <SideNav />
      </aside>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-navy/50 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(18rem,86vw)] flex-col bg-gradient-to-b from-navy via-navy-2 to-navy-mid shadow-card">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-xl px-3 py-2 text-sm font-semibold text-white/80 hover:bg-white/10"
            >
              Close
            </button>
            <SideNav onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-panel/90 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
            className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-semibold text-ink"
          >
            Menu
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange text-xs font-extrabold text-white">
              CT
            </div>
            <span className="truncate text-sm font-semibold text-ink">
              Captain Truck
            </span>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-5 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
