import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'info' | 'success' | 'warning' | 'danger';

type Props = {
  children: ReactNode;
  tone?: Tone;
  className?: string;
  role?: 'alert' | 'status';
};

const tones: Record<Tone, string> = {
  info: 'border-blue/30 bg-blue-soft text-blue',
  success: 'border-green/30 bg-green-soft text-green',
  warning: 'border-amber/30 bg-amber-soft text-amber',
  danger: 'border-danger/30 bg-orange-soft text-danger',
};

export function Alert({
  children,
  tone = 'info',
  className,
  role = 'alert',
}: Props) {
  return (
    <div
      role={role}
      className={cn(
        'rounded-xl border px-4 py-3 text-sm',
        tones[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}
