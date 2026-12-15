'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PipelineStages } from './pipeline-stages';

type Stage = { title: string; body: string };

const MORSE: Record<string, string> = { R: '.-.', A: '.-', I: '..', S: '...', F: '..-.', E: '.', C: '-.-.' };

/** The step's first letter in Morse, set big: the brand's alphabet, read from the step's own name. */
function Letter({ word }: { word: string }) {
  const code = MORSE[word[0]?.toUpperCase() ?? ''] ?? '.';
  return (
    <span aria-hidden className="flex h-12 items-center gap-5">
      {[...code].map((c, i) => (
        <span
          key={i}
          className={`h-full rounded-full bg-signal ${c === '.' ? 'aspect-square' : 'aspect-[2.8]'}`}
        />
      ))}
    </span>
  );
}

/**
 * The five steps as a pinned scene: the reader scrolls down, the steps pan across, and a line along the top fills as
 * the project moves through them. Mounted after hydration on wide screens with motion allowed; everyone else (phones,
 * reduced motion, no JavaScript) reads the same steps as a plain list.
 */
export function StepsPan({ stages, head }: { stages: Stage[]; head: ReactNode }) {
  const reduce = useReducedMotion();
  const [on, setOn] = useState(false);
  useEffect(() => {
    const mq = matchMedia('(min-width: 1024px)');
    const set = () => setOn(mq.matches);
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, []);
  if (!on || reduce !== false)
    return (
      <div className="mx-auto max-w-7xl px-5 py-[var(--section-gap)] sm:px-8">
        {head}
        <div className="mt-16">
          <PipelineStages stages={stages} />
        </div>
      </div>
    );
  return <Pan stages={stages} head={head} />;
}

function Pan({ stages, head }: { stages: Stage[]; head: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const [distance, setDistance] = useState(0);
  useEffect(() => {
    const measure = () => {
      if (track.current) setDistance(Math.max(0, track.current.scrollWidth - track.current.clientWidth));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  const { scrollYProgress: p } = useScroll({ target: wrap, offset: ['start start', 'end end'] });
  const x = useTransform(p, [0, 1], [0, -distance]);
  const fill = useTransform(p, [0, 1], [0.06, 1]);
  return (
    // The wrapper's height is the scroll the pan needs: one screen plus the track's overflow.
    <div ref={wrap} className="relative" style={{ height: `calc(100dvh + ${distance}px)` }}>
      {/* Full bleed: the panels travel past the container to the screen edge; the frame clips them there. */}
      <div className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col justify-center overflow-hidden">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          {head}
          <div aria-hidden className="mt-12 mb-8 h-0.5 w-full bg-border">
            <motion.div className="h-full origin-left bg-primary" style={{ scaleX: fill }} />
          </div>
          <motion.ol ref={track} className="flex gap-6" style={{ x }}>
            {stages.map((s, i) => (
              <li
                key={s.title}
                className="flex h-[min(26rem,58dvh)] w-[min(30rem,38vw)] shrink-0 flex-col justify-between rounded-card border border-border bg-card p-8 xl:p-10"
              >
                <h3 className="text-[length:var(--text-title)]">
                  <span className="mr-3 text-base text-muted-foreground" data-num>
                    {i + 1}
                  </span>
                  {s.title}
                </h3>
                <Letter word={s.title} />
                <p className="max-w-[34ch] text-lg text-muted-foreground">{s.body}</p>
              </li>
            ))}
            {/* Room at the end, so the last step can come to rest at the left edge of the frame. */}
            <li aria-hidden className="w-[30vw] shrink-0" />
          </motion.ol>
        </div>
      </div>
    </div>
  );
}
