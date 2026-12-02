import { cn } from '@/lib/cn';

export type TabItem = {
  id: string;
  label: string;
  count?: number;
};

type Props = {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
};

export function Tabs({ items, value, onChange, className }: Props) {
  return (
    <div className={cn('flex gap-1 border-b border-line', className)}>
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              'border-b-2 -mb-px px-3 py-2 text-sm font-semibold transition-colors',
              active
                ? 'border-orange text-orange-deep'
                : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {item.label}
            {item.count != null ? ` (${item.count})` : ''}
          </button>
        );
      })}
    </div>
  );
}
