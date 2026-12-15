import type { ReactNode } from 'react';
import type { DitMood } from './brand/dit';
import { MorsePattern } from './brand/morse-pattern';

/**
 * The header shared by the content pages (DPG explainer, compliance, legal, tour). The title owns the left; on wide
 * screens the Morse pattern (each page passes its own seed) sits low on the right. A `note` (a draft or status line)
 * runs as a full-width strip under the header, and `children` sit under the lede for a page's own summary.
 */
export function PageHeader({
  title,
  lede,
  note,
  pip,
  children,
}: {
  title: string;
  lede?: string;
  note?: string;
  pip?: { seed: number; mood?: DitMood };
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-border">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-16 pb-14 sm:px-8 sm:pt-24 sm:pb-20 lg:grid-cols-12 lg:items-end">
        <div className="min-w-0 animate-rise lg:col-span-8">
          <h1 className="max-w-4xl text-[length:var(--text-display-s)] leading-[1.06]">{title}</h1>
          {lede && <p className="lead mt-6 text-ink-2">{lede}</p>}
          {children}
        </div>
        {pip && (
          <MorsePattern
            seed={pip.seed}
            mood={pip.mood}
            cols={9}
            rows={lede ? 6 : 4}
            className="hidden w-full animate-rise [animation-delay:120ms] lg:col-span-4 lg:block"
          />
        )}
      </div>
      {note && (
        <div className="border-t border-border bg-card">
          <p className="mx-auto flex max-w-7xl items-center gap-3 px-5 py-3 text-sm text-ink-2 sm:px-8">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-signal" />
            {note}
          </p>
        </div>
      )}
    </header>
  );
}
