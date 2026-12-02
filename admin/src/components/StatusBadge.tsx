import { cn } from '@/lib/cn';
import { formatStatus } from '@/lib/money';

const TONES: Record<string, string> = {
  PENDING_ADMIN: 'bg-amber-soft text-amber border-amber/25',
  APPROVED_ASSIGNED: 'bg-green-soft text-green border-green/25',
  IN_PROGRESS: 'bg-blue-soft text-blue border-blue/25',
  COMPLETED: 'bg-canvas text-ink border-line',
  REJECTED: 'bg-orange-soft text-danger border-danger/25',
  CANCELLED: 'bg-canvas text-muted border-line',
  DRAFT: 'bg-canvas text-muted border-line',
  AWAITING_ROUTE_SELECTION: 'bg-amber-soft/70 text-amber border-amber/20',
  ASSIGNED: 'bg-amber-soft text-amber border-amber/25',
  EN_ROUTE_PICKUP: 'bg-blue-soft text-blue border-blue/25',
  ARRIVED_PICKUP: 'bg-blue-soft text-blue border-blue/25',
  IN_TRANSIT: 'bg-blue-soft text-blue border-blue/25',
  DELIVERED: 'bg-green-soft text-green border-green/25',
  ACTIVE: 'bg-green-soft text-green border-green/25',
  DISABLED: 'bg-orange-soft text-danger border-danger/25',
  PENDING: 'bg-amber-soft text-amber border-amber/25',
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const tone = TONES[status] ?? 'bg-canvas text-ink border-line';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize',
        tone,
        className,
      )}
    >
      {formatStatus(status)}
    </span>
  );
}
