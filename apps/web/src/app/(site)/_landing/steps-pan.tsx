'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PipelineStages } from './pipeline-stages';

type Stage = { title: string; body: string };

const RHYTHM = ['dot', 'dash', 'dot', 'dash', 'dot'] as const;

/**
 * The Raydr mark's dot-dash rhythm, one mark per step, lit up to this step: how far along the project is. As the
 * steps pan past, marigold pours into the lit marks one after another, like dye soaking along the thread. The pour
 * runs on the pan's scroll timeline (globals.css, `.steps-pour`); its resting state is the full mark.
 */
function Progress({ step }: { step: number }) {
  // Card i pours while it crosses the frame: a window of the pan's progress, split evenly across its lit marks.
  const start = step === 0 ? 0 : (step - 1) * 20 + 5;
  const end = step * 20 + 15;
  const slice = (end - start) / (step + 1);
  return (
    <span aria-hidden className="mt-10 flex h-7 items-center gap-3">
      {RHYTHM.map((m, i) => (
        <span
          key={i}
          className={`relative h-full overflow-hidden rounded-full bg-field ${m === 'dot' ? 'aspect-square' : 'aspect-[2.8]'}`}
        >
          {i <= step && (
            <span
              className="steps-pour absolute inset-0 origin-left rounded-full bg-signal"
              style={{ animationRange: `contain ${start + slice * i}% contain ${start + slice * (i + 1)}%` }}
            />
          )}
        </span>
      ))}
    </span>
  );
}

/**
 * The five steps as a pinned scene: the reader scrolls down, the steps pan across, and a line along the top fills as
 * the project moves through them. The movement is a CSS scroll timeline (globals.css, `.steps-pan`); this only
 * measures how far the track has to travel. Mounted after hydration on wide screens with motion allowed and scroll
 * timelines supported; everyone else (phones, reduced motion, no JavaScript, older browsers) reads a plain list.
 */
export function StepsPan({ stages, head }: { stages: Stage[]; head: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!CSS.supports('animation-timeline: view()')) return;
    const mq = matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)');
    const set = () => setOn(mq.matches);
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, []);
  if (!on)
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
  return (
    // The wrapper's height is the scroll the pan needs: one screen plus the track's overflow. It is also the scroll
    // timeline the track and the progress line run on.
    <div
      ref={wrap}
      className="steps-pan relative"
      style={{ height: `calc(100dvh + ${distance}px)`, '--pan': `${-distance}px` } as CSSProperties}
    >
      {/* Full bleed: the panels travel past the container to the screen edge; the frame clips them there. */}
      <div className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col justify-center overflow-hidden">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          {head}
          <div aria-hidden className="mt-12 mb-8 h-0.5 w-full bg-border">
            <div className="steps-pan-fill h-full origin-left bg-primary" />
          </div>
          <ol ref={track} className="steps-pan-track flex gap-6">
            {stages.map((s, i) => (
              <li
                key={s.title}
                className="flex h-[min(26rem,58dvh)] w-[min(30rem,38vw)] shrink-0 flex-col rounded-card border border-border bg-card p-8 xl:p-10"
              >
                <h3 className="text-[length:var(--text-title)]">
                  <span className="mr-3 text-base text-muted-foreground" data-num>
                    {i + 1}
                  </span>
                  {s.title}
                </h3>
                <Progress step={i} />
                <p className="mt-auto max-w-[34ch] text-lg text-muted-foreground">{s.body}</p>
              </li>
            ))}
            {/* Room at the end, so the last step can come to rest at the left edge of the frame. */}
            <li aria-hidden className="w-[30vw] shrink-0" />
          </ol>
        </div>
      </div>
    </div>
  );
}
