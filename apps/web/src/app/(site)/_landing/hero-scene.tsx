import type { ReactNode } from 'react';

/**
 * The hero as one camera move. The poster holds while the reader scrolls: the cloth behind it eases closer, the
 * headline lifts away, and the readiness signal grows to the middle of the frame, handing over to the nine checks
 * below. A CSS scroll timeline on wide screens (globals.css, `.hero-scene`); phones, reduced motion and browsers
 * without scroll timelines get the still poster at its normal height.
 */
export function HeroScene({
  background,
  content,
  signal,
}: {
  background: ReactNode;
  content: ReactNode;
  signal: ReactNode;
}) {
  return (
    <section aria-labelledby="hero-h" data-spotlight className="hero-scene night relative isolate">
      <div className="sticky top-16 flex h-[calc(100dvh-4rem)] max-h-[60rem] min-h-[36rem] items-end overflow-hidden">
        <div aria-hidden className="hero-scene-bg absolute inset-0 -z-10 max-lg:opacity-45">
          {background}
        </div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,var(--color-scrim)_0%,color-mix(in_oklch,var(--color-scrim)_80%,transparent)_42%,transparent_85%),linear-gradient(to_right,color-mix(in_oklch,var(--color-scrim)_70%,transparent)_0%,transparent_60%)]"
        />
        {/* Phones: the text column covers most of the frame, so the cloth recedes further behind it. */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,var(--color-scrim)_0%,color-mix(in_oklch,var(--color-scrim)_88%,transparent)_55%,transparent_92%)] lg:hidden"
        />
        {/* A faint warm light that follows the pointer across the cloth (mouse only; PointerFx sets --sx/--sy). */}
        <div aria-hidden className="cursor-glow absolute inset-0 -z-10" />
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-5 pt-24 pb-14 sm:px-8 sm:pb-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end">
          <div className="hero-scene-text min-w-0">{content}</div>
          <div className="hero-scene-signal min-w-0 origin-bottom-left lg:mb-2">{signal}</div>
        </div>
      </div>
    </section>
  );
}
