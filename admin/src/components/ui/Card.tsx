import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Props = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  padded?: boolean;
  shadow?: boolean;
};

export function Card({
  children,
  className,
  padded = true,
  shadow = true,
  ...rest
}: Props) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-line bg-panel',
        padded && 'p-5',
        shadow && 'shadow-card',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
