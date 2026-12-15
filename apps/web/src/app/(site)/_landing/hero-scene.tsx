'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * The hero as one camera move. The poster holds while the reader scrolls: the cloth behind it eases closer, the
 * headline lifts away, and the readiness signal grows to the middle of the frame, handing over to the nine checks
 * below. Reduced motion (and no JavaScript) gets the still poster at its normal height.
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
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  // The camera move needs the wide two-column poster; phones get the still poster.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = matchMedia('(min-width: 1024px)');
    const set = () => setWide(mq.matches);
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, []);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const bgScale = useTransform(p, [0, 1], [1, 1.18]);
  const textY = useTransform(p, [0, 0.45], [0, -80]);
  const textOpacity = useTransform(p, [0.05, 0.4], [1, 0]);
  const signalScale = useTransform(p, [0.1, 0.6], [1, 1.9]);
  const signalX = useTransform(p, [0.1, 0.6], ['0%', '-132%']);
  const signalY = useTransform(p, [0.1, 0.6], ['0%', '-160%']);
  const still = reduce !== false || !wide; // still on the server, on phones and for reduced motion

  return (
    <section
      ref={ref}
      aria-labelledby="hero-h"
      data-spotlight
      className="night relative isolate motion-safe:lg:h-[175vh]"
    >
      <div className="sticky top-16 flex h-[calc(100dvh-4rem)] max-h-[60rem] min-h-[36rem] items-end overflow-hidden">
        <motion.div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={still ? undefined : { scale: bgScale }}
        >
          {background}
        </motion.div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,var(--color-scrim)_0%,color-mix(in_oklch,var(--color-scrim)_80%,transparent)_42%,transparent_85%),linear-gradient(to_right,color-mix(in_oklch,var(--color-scrim)_70%,transparent)_0%,transparent_60%)]"
        />
        {/* A warm lamp that follows the pointer across the cloth (mouse only; PointerFx sets --sx/--sy). */}
        <div aria-hidden className="cursor-glow absolute inset-0 -z-10" />
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-5 pt-24 pb-14 sm:px-8 sm:pb-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end">
          <motion.div className="min-w-0" style={still ? undefined : { y: textY, opacity: textOpacity }}>
            {content}
          </motion.div>
          <motion.div
            className="min-w-0 origin-bottom-left lg:mb-2"
            style={still ? undefined : { scale: signalScale, x: signalX, y: signalY }}
          >
            {signal}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
