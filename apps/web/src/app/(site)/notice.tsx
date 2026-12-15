import type { ReactNode } from 'react';
import { Dit, type DitMood } from '@/components/brand/dit';

/**
 * The frame for one-purpose pages reached from an email or another site (unsubscribe, confirm an address, GitHub
 * setup, an appeal): Dit, one title, what happened, one way on. Same shape as the invitation card.
 */
export function Notice({
  mood = 'idle',
  title,
  children,
  wide = false,
}: {
  mood?: DitMood;
  title: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <main className={`mx-auto px-5 py-14 sm:py-20 ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
      <div className="rounded-card border border-border bg-card p-7 sm:p-9">
        <Dit mood={mood} className="size-16" />
        <h1 className="mt-6 text-2xl font-medium text-balance">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export const noticeBody = 'mt-3 text-muted-foreground';
export const noticeLink =
  'text-sm underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current';
