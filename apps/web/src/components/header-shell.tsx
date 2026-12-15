'use client';

import { MotionConfig, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useState, type ReactNode } from 'react';

/**
 * The site header morphs as you scroll: a full-width bar at the top of the page, a floating pill once you are
 * reading. Motion animates the change with transforms (layout FLIP), never width or height. The header keeps its
 * 4rem in the flow either way, so nothing below moves. Reduced motion snaps between the two.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const { scrollY } = useScroll();
  // Discrete: flips once at the threshold, not on every scroll frame.
  const [docked, setDocked] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => {
    if (y > 40 !== docked) setDocked(y > 40);
  });
  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 420, damping: 40 }}>
      {/* Docked, the strip around the pill fades the page out underneath it, so content slips away rather than
          showing through in hard bands. */}
      <header
        data-docked={docked || undefined}
        className="sticky top-0 z-40 h-16 data-docked:bg-linear-to-b data-docked:from-background data-docked:from-55% data-docked:to-transparent"
      >
        <motion.div
          layout
          style={{ borderRadius: docked ? 6 : 0 }}
          className={
            docked
              ? 'mx-2 mt-2 h-14 border border-border bg-background/85 shadow-[0_10px_30px_-14px_color-mix(in_oklch,var(--color-ink)_35%,transparent)] backdrop-blur-md sm:mx-auto sm:max-w-5xl'
              : 'h-16 border-b border-border bg-background/92 backdrop-blur-md'
          }
        >
          <motion.div layout="position" className="h-full">
            {children}
          </motion.div>
        </motion.div>
      </header>
    </MotionConfig>
  );
}
