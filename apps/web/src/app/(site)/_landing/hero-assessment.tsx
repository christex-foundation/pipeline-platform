'use client';

import { CircleDashed, LoaderCircle, Minus, RotateCcw, UserCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ReadinessSignal } from '@/components/brand/readiness-signal';
import { shouldPlay } from '@/components/motion';

type Status = 'MET' | 'PARTIAL' | 'HUMAN';
export type HeroRow = { id: string; name: string; note?: string; status: Status };

const STEP_MS = 340;
const TONE = { MET: 'text-foreground', PARTIAL: 'text-ink-3', HUMAN: 'text-ink-2' } as const;

/** A check's result as a mark: met is a marigold dot, the rest say what they need. */
function Mark({ status }: { status: Status }) {
  if (status === 'MET') return <span aria-hidden className="size-2.5 rounded-full bg-signal" />;
  const Icon = status === 'PARTIAL' ? Minus : UserCheck;
  return <Icon aria-hidden className="size-3.5" />;
}

/**
 * An example check running through the nine DPG indicators one by one, each with what it asks for in plain words.
 * Server-rendered finished, so it reads without JavaScript; it replays when it scrolls into view and on demand.
 */
export function HeroAssessment({
  rows,
  labels,
}: {
  rows: HeroRow[];
  labels: {
    example: string;
    project: string;
    checking: string;
    done: string;
    replay: string;
    met: string;
    status: Record<Status, string>;
    footnote: string;
  };
}) {
  const [step, setStep] = useState(rows.length);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  const play = () => {
    clearInterval(timer.current);
    setStep(0);
    timer.current = setInterval(
      () =>
        setStep((s) => {
          if (s + 1 >= rows.length) clearInterval(timer.current);
          return s + 1;
        }),
      STEP_MS,
    );
  };
  useEffect(() => {
    const el = panel.current;
    if (!el || !shouldPlay(el)) return () => clearInterval(timer.current);
    // Plays once, the first time the card is on screen.
    const seen = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          seen.disconnect();
          play();
        }
      },
      { threshold: 0.35 },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      clearInterval(timer.current);
    };
  }, []);

  const checked = rows.slice(0, step);
  const met = checked.filter((r) => r.status === 'MET').length;
  const running = step < rows.length;

  return (
    <div ref={panel} data-spotlight className="glow-fx rounded-card border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <p className="truncate font-semibold">{labels.project}</p>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {running ? labels.checking : labels.done}
          </p>
        </div>
        <span className="shrink-0 rounded-control border border-field px-2.5 py-0.5 text-xs text-ink-2">
          {labels.example}
        </span>
      </div>

      <ol>
        {rows.map((r, i) => {
          const done = i < step;
          const current = i === step && running;
          return (
            <li
              key={r.id}
              className={`grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-border px-5 py-3.5 transition-colors duration-(--dur-short) last:border-b-0 sm:px-6 ${current ? 'bg-accent' : ''}`}
            >
              <span className="text-sm text-muted-foreground" data-num>
                {r.id}
              </span>
              <div className="min-w-0">
                <p className={done ? 'font-semibold text-foreground' : 'font-semibold text-muted-foreground'}>
                  {r.name}
                </p>
                {r.note && <p className="mt-0.5 text-sm text-muted-foreground">{r.note}</p>}
              </div>
              <span
                className={`flex shrink-0 items-center gap-2 self-center text-sm ${done ? TONE[r.status] : 'text-muted-foreground'}`}
              >
                {done ? (
                  <Mark status={r.status} />
                ) : current ? (
                  <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
                ) : (
                  <CircleDashed aria-hidden className="size-3.5" />
                )}
                <span className="hidden sm:inline">{done ? labels.status[r.status] : ''}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-4 sm:px-6">
        <div className="flex items-center gap-4">
          <p className="text-sm text-muted-foreground">
            <span className="font-display text-2xl font-semibold text-foreground" data-num>
              {met}
            </span>{' '}
            / {rows.length} {labels.met}
          </p>
          <ReadinessSignal met={met} total={rows.length} className="h-2.5 gap-1.5" />
        </div>
        <button
          type="button"
          onClick={play}
          disabled={running}
          className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-2 text-sm text-muted-foreground transition-colors duration-(--dur-micro) hover:bg-accent hover:text-foreground active:bg-secondary disabled:cursor-not-allowed disabled:opacity-55"
        >
          <RotateCcw aria-hidden className="size-3.5" />
          {labels.replay}
        </button>
      </div>
      <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground sm:px-6">
        {labels.footnote}
      </p>
    </div>
  );
}
