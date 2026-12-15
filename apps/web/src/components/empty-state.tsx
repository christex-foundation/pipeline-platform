import type { ReactNode } from 'react';
import type { DitMood } from './brand/dit';
import { MorsePattern } from './brand/morse-pattern';

/**
 * What an empty list shows: Dit in its pipe mosaic, what's missing in plain words, and the one way to fill it.
 * `lg` for a page's main list, `sm` for a side list or a panel.
 */
export function EmptyState({
  title,
  body,
  action,
  mood = 'idle',
  seed = 7,
  size = 'lg',
  className = '',
}: {
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  mood?: DitMood;
  /** A different seed per place, so each empty screen draws its own network. */
  seed?: number;
  size?: 'lg' | 'sm';
  className?: string;
}) {
  if (size === 'sm')
    return (
      <div
        className={`flex items-center gap-4 rounded-card border border-dashed border-rule py-3 pr-5 pl-2 ${className}`}
      >
        <MorsePattern seed={seed} mood={mood} cols={5} rows={4} density={0.5} className="w-28 shrink-0" />
        <div className="min-w-0 space-y-1 text-sm">
          <p className="font-medium text-pretty">{title}</p>
          {body && <p className="text-muted-foreground">{body}</p>}
          {action && <div className="pt-1">{action}</div>}
        </div>
      </div>
    );
  return (
    <div
      className={`grid items-center overflow-hidden rounded-card border border-dashed border-rule md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] ${className}`}
    >
      <div className="order-2 space-y-2 p-6 sm:p-8 md:order-1">
        <p className="text-lg font-medium text-balance">{title}</p>
        {body && <p className="max-w-[48ch] text-sm text-muted-foreground">{body}</p>}
        {action && <div className="pt-3">{action}</div>}
      </div>
      <MorsePattern
        seed={seed}
        mood={mood}
        cols={10}
        rows={6}
        className="order-1 mx-auto w-full max-w-sm px-6 pt-6 md:order-2 md:max-w-none md:p-4"
      />
    </div>
  );
}
