'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * The site header morphs as you scroll: a full-width bar at the top of the page, a floating pill once you are
 * reading. Two backgrounds swap: the bar fades out while the pill fades in and settles into place (globals.css,
 * `.site-header`; transform and opacity only). A sentinel 40px down the page says when, through an
 * IntersectionObserver, not a scroll listener. The header keeps its 4rem in the flow, so nothing below moves.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [docked, setDocked] = useState(false);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setDocked(!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <div ref={sentinel} aria-hidden className="pointer-events-none absolute top-10 left-0 h-px w-px" />
      {/* Docked, the strip around the pill fades the page out underneath it, so content slips away rather than
          showing through in hard bands. */}
      <header
        data-docked={docked || undefined}
        className="site-header sticky top-0 z-40 h-16 data-docked:bg-linear-to-b data-docked:from-background data-docked:from-55% data-docked:to-transparent"
      >
        <div
          aria-hidden
          className="site-header-bar absolute inset-0 border-b border-border bg-background/92 backdrop-blur-md"
        />
        <div
          aria-hidden
          className="site-header-pill absolute inset-x-2 top-2 bottom-0 mx-auto max-w-[78rem] rounded-card border border-border bg-background/85 shadow-[0_10px_30px_-14px_color-mix(in_oklch,var(--color-ink)_35%,transparent)] backdrop-blur-md"
        />
        <div className="site-header-content relative h-full">{children}</div>
      </header>
    </>
  );
}
