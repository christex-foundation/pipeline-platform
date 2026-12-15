'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** The product screenshot comes up to full size as it reaches the middle of the screen, like a camera pushing in. */
export function ZoomIn({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // The server can't know the motion setting: render still, then start the push-in once hydrated.
  const [live, setLive] = useState(false);
  useEffect(() => {
    const go = () => setLive(true);
    go();
  }, []);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const scale = useTransform(p, [0, 1], [0.86, 1]);
  const y = useTransform(p, [0, 1], [48, 0]);
  return (
    <motion.div
      ref={ref}
      className={`origin-top ${className}`}
      style={live && reduce === false ? { scale, y } : undefined}
    >
      {children}
    </motion.div>
  );
}
