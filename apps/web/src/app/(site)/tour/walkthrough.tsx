'use client';

import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { inView } from 'motion';
import { useEffect, useRef, useState } from 'react';

type Shot = { key: string; role: string; title: string; body: string };
type Labels = { demo: string; open: string; close: string; prev: string; next: string; of: string };
const src = (key: string) => `/tour/${key}.jpg`;

/**
 * A scroll-driven tour: captions scroll on the left while the screen beside them stays put and changes to match.
 * Below `lg` each caption carries its own screen. Every screen opens full size (arrow keys, Esc, swipe).
 */
export function Walkthrough({
  roles,
  shots,
  labels,
}: {
  roles: { id: string; label: string }[];
  shots: Shot[];
  labels: Labels;
}) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(0);
  const steps = useRef<(HTMLElement | null)[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  // The step crossing the middle of the viewport owns the frame.
  useEffect(() => {
    const stops = steps.current.map((el, n) =>
      el ? inView(el, () => setActive(n), { margin: '-45% 0px -45% 0px' }) : () => {},
    );
    return () => stops.forEach((s) => s());
  }, []);

  const go = (n: number) => setOpen((n + shots.length) % shots.length);
  const show = (n: number) => {
    setOpen(n);
    dialog.current?.showModal();
  };
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => (touchX.current = e.touches[0]!.clientX),
    onTouchEnd: (e: React.TouchEvent) => {
      const dx = e.changedTouches[0]!.clientX - (touchX.current ?? 0);
      if (Math.abs(dx) > 40) go(open + (dx < 0 ? 1 : -1));
    },
  };
  const roleLabel = (id: string) => roles.find((r) => r.id === id)?.label ?? id;
  const count = (n: number) =>
    labels.of.replace('{n}', String(n + 1)).replace('{total}', String(shots.length));
  const iconButton =
    'inline-flex size-9 items-center justify-center rounded-control border border-field transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2';

  return (
    <div className="grid gap-x-16 lg:grid-cols-12">
      <ol className="lg:col-span-5">
        {shots.map((s, n) => {
          const first = n === 0 || shots[n - 1]!.role !== s.role;
          return (
            <li
              key={s.key}
              ref={(el) => void (steps.current[n] = el)}
              id={first ? `tour-${s.role}` : undefined}
              className="scroll-mt-24 border-t border-border py-12 first:border-t-0 lg:flex lg:min-h-[72vh] lg:flex-col lg:justify-center lg:py-16"
            >
              {first && <h2 className="mb-8 text-base text-ink-2">{roleLabel(s.role)}</h2>}
              <div className="relative">
                {/* The active step's marker: a marigold rule that grows beside it. */}
                <span
                  aria-hidden
                  className={`absolute top-0 -left-5 hidden h-full w-0.5 origin-top bg-signal transition-transform duration-500 motion-reduce:transition-none lg:block ${n === active ? 'scale-y-100' : 'scale-y-0'}`}
                />
                <span data-num className="font-display text-sm text-signal-text">
                  {String(n + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 text-2xl leading-tight">{s.title}</h3>
                <p className="mt-4 max-w-[46ch] text-lg text-muted-foreground">{s.body}</p>
              </div>
              <button
                type="button"
                onClick={() => show(n)}
                aria-label={`${labels.open}: ${s.title}`}
                className="mt-6 block w-full cursor-zoom-in overflow-hidden rounded-card border border-border lg:hidden"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- static screenshots, sized; no optimizer needed */}
                {/* This button only shows below lg: the phone-sized capture, readable at this width. */}
                <img
                  src={`/tour/m/${s.key}.jpg`}
                  width={780}
                  height={1280}
                  alt=""
                  loading="lazy"
                  className="h-auto w-full"
                />
              </button>
            </li>
          );
        })}
      </ol>

      {/* The frame: every screen stacked, only the active one shown, so changing steps is a crossfade. */}
      <div className="hidden lg:col-span-7 lg:block">
        <figure className="sticky top-[max(6rem,calc(50vh-18rem))]">
          <div className="flex items-baseline justify-between gap-4 pb-3 text-sm">
            <span className="text-ink-2">{roleLabel(shots[active]!.role)}</span>
            <span className="text-muted-foreground" aria-hidden>
              {count(active)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => show(active)}
            aria-label={`${labels.open}: ${shots[active]!.title}`}
            className="group relative block aspect-[1440/900] w-full cursor-zoom-in overflow-hidden rounded-card border border-border bg-card"
          >
            {shots.map((s, n) => (
              // eslint-disable-next-line @next/next/no-img-element -- static screenshots, sized; no optimizer needed
              <img
                key={s.key}
                src={src(s.key)}
                width={1440}
                height={900}
                alt=""
                loading={n === 0 ? 'eager' : 'lazy'}
                className={`absolute inset-0 h-full w-full object-cover object-top transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                  n === active ? 'scale-100 opacity-100' : 'scale-[0.985] opacity-0'
                }`}
              />
            ))}
            <span className="absolute right-4 bottom-4 inline-flex size-9 items-center justify-center rounded-control night bg-scrim/70 text-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <Maximize2 aria-hidden className="size-4" />
            </span>
          </button>
          <figcaption className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
            <span className="inline-flex gap-1" aria-hidden>
              {shots.map((s, n) => (
                <span
                  key={s.key}
                  className={`size-1.5 rounded-full ${n === active ? 'bg-signal' : 'bg-field/45'}`}
                />
              ))}
            </span>
            {labels.demo}
          </figcaption>
        </figure>
      </div>

      <dialog
        ref={dialog}
        aria-label={shots[open]!.title}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(open + 1);
          else if (e.key === 'ArrowLeft') go(open - 1);
        }}
        className="m-auto max-h-none max-w-none night bg-transparent p-0 text-foreground backdrop:bg-scrim/90"
        {...swipe}
      >
        <div className="relative w-[min(96vw,1600px)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- full-size view of the same file */}
          <img
            src={src(shots[open]!.key)}
            width={1440}
            height={900}
            alt={shots[open]!.title}
            className="h-auto w-full rounded-card"
          />
          <div className="mt-3 flex items-center justify-between gap-4 text-sm">
            <p>{shots[open]!.title}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => go(open - 1)}
                aria-label={labels.prev}
                className={iconButton}
              >
                <ChevronLeft aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => go(open + 1)}
                aria-label={labels.next}
                className={iconButton}
              >
                <ChevronRight aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => dialog.current?.close()}
                aria-label={labels.close}
                className={iconButton}
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}
