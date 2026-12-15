'use client';

import { scroll } from 'motion';
import { useEffect, useRef, useState } from 'react';

/**
 * The five stages a project moves through, joined by a line that fills as the reader scrolls past them:
 * the page's own scroll stands in for the project's progress.
 */
export function PipelineStages({ stages }: { stages: { title: string; body: string }[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const [progress, setProgress] = useState(1);
  useEffect(() => {
    if (!ref.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return scroll((p: number) => setProgress(Math.min(1, p * 1.25)), {
      target: ref.current,
      offset: ['start 85%', 'end 55%'],
    });
  }, []);
  const n = stages.length;
  return (
    <ol ref={ref} className="relative grid gap-10 md:grid-cols-5 md:gap-6">
      {/* Track: vertical on small screens, horizontal from md. */}
      <div
        aria-hidden
        className="absolute top-2 bottom-2 left-2 w-px bg-border md:top-2 md:right-0 md:bottom-auto md:left-2 md:h-px md:w-auto"
      >
        <div
          className="h-full w-full origin-top bg-primary md:hidden"
          style={{ transform: `scaleY(${progress})` }}
        />
        <div
          className="hidden h-full w-full origin-left bg-primary md:block"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
      {stages.map((s, i) => {
        const reached = progress >= (n === 1 ? 0 : i / (n - 1)) - 0.001;
        return (
          <li key={s.title} className="relative pl-9 md:pl-0">
            <span
              aria-hidden
              className={`absolute top-0 left-0 size-4 rounded-full border-2 transition-[background-color,border-color] duration-(--dur-long) md:relative md:block ${reached ? 'border-primary bg-primary' : 'border-field bg-background'}`}
            />
            <h3 className="text-[length:var(--text-title)] md:mt-6">
              <span className="mr-3 text-base text-muted-foreground" data-num>
                {i + 1}
              </span>
              {s.title}
            </h3>
            <p className="mt-3 text-muted-foreground md:max-w-[26ch]">{s.body}</p>
          </li>
        );
      })}
    </ol>
  );
}
