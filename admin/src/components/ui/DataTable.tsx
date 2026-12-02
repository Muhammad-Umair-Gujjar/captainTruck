import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Props = {
  children: ReactNode;
  className?: string;
};

/** Bordered panel around a native table — pages still own columns/rows. */
export function DataTable({ children, className }: Props) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-line bg-panel shadow-card',
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">{children}</table>
      </div>
    </div>
  );
}

export function DataTableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="bg-canvas text-xs uppercase tracking-wide text-muted">
      {children}
    </thead>
  );
}

export function DataTableRow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <tr className={cn('border-t border-line hover:bg-canvas/80', className)}>
      {children}
    </tr>
  );
}
