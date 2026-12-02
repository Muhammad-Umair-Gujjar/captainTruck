import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  loading?: boolean;
  loadingLabel?: string;
  children: ReactNode;
};

const variants: Record<Variant, string> = {
  primary:
    'bg-orange text-white hover:bg-orange-deep shadow-soft disabled:bg-orange/50',
  secondary:
    'bg-panel text-ink border border-line hover:bg-canvas disabled:opacity-50',
  danger:
    'bg-red text-white hover:bg-red/90 disabled:opacity-50',
  ghost:
    'bg-transparent text-orange-deep hover:bg-orange-soft disabled:opacity-50',
};

export function Button({
  variant = 'primary',
  loading = false,
  loadingLabel = 'Working…',
  className,
  disabled,
  children,
  type = 'button',
  ...rest
}: Props) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {loading ? loadingLabel : children}
    </button>
  );
}
