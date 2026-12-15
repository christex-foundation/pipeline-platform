import type { DitMood } from './brand/dit';
import { MorsePattern } from './brand/morse-pattern';

/**
 * The header band shared by the content pages (DPG explainer, compliance, legal, tour). On wide screens the Morse
 * pattern fills the space beside the title; each page passes its own seed so no two draw the same pattern.
 */
export function PageHeader({
  title,
  lede,
  note,
  pip,
}: {
  title: string;
  lede: string;
  note?: string;
  pip?: { seed: number; mood?: DitMood };
}) {
  return (
    <header className="border-b border-border">
      <div
        className={`mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 ${pip ? 'grid items-center gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]' : ''}`}
      >
        <div className="animate-rise">
          {note && (
            <p className="mb-6 inline-block border-l-2 border-signal bg-card py-2 pr-4 pl-3 text-sm text-ink-2">
              {note}
            </p>
          )}
          <h1 className="max-w-4xl text-[length:var(--text-display-s)] leading-[1.06]">{title}</h1>
          <p className="lead mt-6 text-muted-foreground">{lede}</p>
        </div>
        {pip && (
          <MorsePattern
            seed={pip.seed}
            mood={pip.mood}
            cols={9}
            rows={6}
            className="hidden w-full animate-rise [animation-delay:120ms] lg:block"
          />
        )}
      </div>
    </header>
  );
}
