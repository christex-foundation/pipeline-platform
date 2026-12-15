import { Minus, UserCheck } from 'lucide-react';
import type { ReactNode } from 'react';

type Status = 'MET' | 'PARTIAL' | 'HUMAN';
export type CheckRow = { id: string; name: string; note?: string; status: Status };

/** Each check is its own scroll timeline; the section shares their names so the sticky tally can follow them. */
const line = (i: number) => `--check-${i}`;

const NODE: Record<Status, string> = {
  MET: 'border-signal',
  PARTIAL: 'border-warn',
  HUMAN: 'border-ink-3',
};
const CHIP: Record<Status, string> = {
  MET: 'border-signal/60 text-signal-text',
  PARTIAL: 'border-warn/60 text-warn',
  HUMAN: 'border-field text-ink-2',
};

function Mark({ status }: { status: Status }) {
  if (status === 'MET') return <span className="size-2.5 rounded-full bg-signal" />;
  if (status === 'PARTIAL') return <Minus className="size-4 text-warn" />;
  return <UserCheck className="size-4 text-ink-2" />;
}

/** The same results as a line of Morse: met is a marigold dot, the rest are dashes. */
function TallyMark({ status }: { status: Status }) {
  if (status === 'MET') return <span className="block size-3 rounded-full bg-signal" />;
  return (
    <span
      className={`block h-3 w-7 rounded-full ${status === 'PARTIAL' ? 'bg-warn/70' : 'border border-ink-3'}`}
    />
  );
}

/**
 * The nine checks as a timeline the reader scrolls down. A marigold line fills the spine, each check slides in and
 * its marker lights as it reaches the middle of the screen, and the sticky tally on the left lights the same mark
 * at the same moment. Pure CSS scroll timelines (globals.css, `.checks-*`): no script, and where they are not
 * supported or motion is reduced, everything shows finished.
 */
export function ChecksTimeline({
  intro,
  rows,
  labels,
}: {
  intro: ReactNode;
  rows: CheckRow[];
  labels: {
    example: string;
    project: string;
    done: string;
    result: string;
    footnote: string;
    status: Record<Status, string>;
  };
}) {
  return (
    <div
      className="grid gap-14 lg:grid-cols-12"
      style={{ timelineScope: rows.map((_, i) => line(i)).join(', ') }}
    >
      <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
        {intro}
        {/* The tally follows the reader only where it can stay pinned beside the list; on phones the hero already shows it. */}
        <div className="mt-12 hidden rounded-card border border-border bg-background p-6 lg:block">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-base">{labels.project}</p>
              <p className="mt-1 text-sm text-muted-foreground">{labels.done}</p>
            </div>
            <span className="rounded-control border border-field px-2 py-0.5 text-xs">{labels.example}</span>
          </div>
          <ol aria-hidden className="mt-7 flex flex-wrap items-center gap-2.5">
            {rows.map((r, i) => (
              <li key={r.id} className="checks-light" style={{ animationTimeline: line(i) }}>
                <TallyMark status={r.status} />
              </li>
            ))}
          </ol>
          <p className="mt-6 font-display text-xl">{labels.result}</p>
          <p className="mt-2 text-xs text-muted-foreground">{labels.footnote}</p>
        </div>
      </div>

      <ol className="relative min-w-0 lg:col-span-7" style={{ viewTimelineName: '--checks' }}>
        {/* The spine, and the marigold that fills it as the reader goes down. */}
        <span aria-hidden className="absolute top-4 bottom-4 left-[1.1875rem] w-0.5 bg-field/60" />
        <span
          aria-hidden
          className="checks-fill absolute top-4 bottom-4 left-[1.1875rem] w-0.5 origin-top bg-signal"
          style={{ animationTimeline: '--checks' }}
        />
        {rows.map((r, i) => (
          <li
            key={r.id}
            className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-5 pb-12 last:pb-0"
            style={{ viewTimelineName: line(i) }}
          >
            <span
              aria-hidden
              className={`checks-light relative flex size-10 items-center justify-center rounded-full border-2 bg-card ${NODE[r.status]}`}
              style={{ animationTimeline: line(i) }}
            >
              <Mark status={r.status} />
            </span>
            <div className="checks-in pt-1.5" style={{ animationTimeline: line(i) }}>
              {/* Phones: the chip goes under the title, so the title keeps the column's full width. */}
              <div className="flex flex-col items-start gap-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-6">
                <h3 className="text-base leading-snug font-semibold sm:text-lg">
                  <span className="mr-3 font-display text-sm text-ink-3 tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {r.name}
                </h3>
                <span
                  className={`rounded-full border px-2.5 sm:mt-1 py-0.5 text-xs whitespace-nowrap ${CHIP[r.status]}`}
                >
                  {labels.status[r.status]}
                </span>
              </div>
              {r.note && <p className="mt-2 max-w-[56ch] text-muted-foreground">{r.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
