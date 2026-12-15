import { DomainError } from '@pipeline/domain';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { StepUp } from './step-up';

/** Shared building blocks for console pages, so every section reads like the overview. */

export const STEP_UP = Symbol('step-up');

/** Runs a service call: a missing step-up becomes STEP_UP, a denial or a missing record a 404. */
export async function guarded<T>(
  fn: () => Promise<T>,
  notFoundCodes: string[] = [],
): Promise<T | typeof STEP_UP> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof DomainError && e.code === 'auth.step_up_required') return STEP_UP;
    if (e instanceof DomainError && (e.kind === 'FORBIDDEN' || notFoundCodes.includes(e.code))) notFound();
    throw e;
  }
}

export function AdminPage({
  title,
  lede,
  meta,
  back,
  children,
}: {
  title: string;
  lede?: ReactNode;
  meta?: ReactNode;
  back?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <main className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-border pb-5">
        <div className="min-w-0">
          {back && (
            <Link
              href={back.href}
              className="mb-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft aria-hidden className="size-3.5" />
              {back.label}
            </Link>
          )}
          <h1 className="max-w-none text-2xl sm:text-3xl">{title}</h1>
          {lede && <div className="mt-2 max-w-[70ch] text-sm leading-6 text-muted-foreground">{lede}</div>}
        </div>
        {meta}
      </header>
      {children}
    </main>
  );
}

/** The step-up prompt inside the page's own header, so every gated page still has its heading. */
export const StepUpPage = ({ title, lede }: { title: string; lede?: string }) => (
  <AdminPage title={title} lede={lede}>
    <StepUp />
  </AdminPage>
);

export function Panel({
  title,
  id,
  more,
  aside,
  children,
  className = '',
}: {
  title?: ReactNode;
  id?: string;
  more?: { href: string; label: string };
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={`min-w-0 rounded-card border border-border bg-card ${className}`}
    >
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3.5">
          <h2 id={id} className="max-w-none text-base">
            {title}
          </h2>
          {aside}
          {more && (
            <Link
              href={more.href}
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              {more.label}
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

/** A queue section's own heading with its count, above the rows. */
export const SectionHead = ({ id, title, count }: { id: string; title: string; count?: number }) => (
  <h2 id={id} className="flex max-w-none items-center gap-2.5 text-lg">
    {title}
    {count !== undefined && (
      <span
        data-num
        className={`rounded-full px-2 font-sans text-xs leading-5 ${count ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'}`}
      >
        {count}
      </span>
    )}
  </h2>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-card border border-border bg-card px-5 py-6 text-sm text-muted-foreground">
    {children}
  </p>
);

const TONES = {
  neutral: 'border-line text-muted-foreground',
  ink: 'border-field bg-paper-3 text-ink-2',
  signal: 'border-primary/40 bg-primary/10 text-signal-text',
  danger: 'border-destructive/40 bg-destructive/10 text-destructive',
  amber: 'border-warn/40 bg-warn/8 text-warn',
} as const;

export const Pill = ({ tone = 'neutral', children }: { tone?: keyof typeof TONES; children: ReactNode }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-control border px-1.5 py-px text-xs whitespace-nowrap ${TONES[tone]}`}
  >
    {children}
  </span>
);

/** Label and value pairs for a record; a missing value says so in words. */
export async function Facts({ items, cols = 2 }: { items: [ReactNode, ReactNode][]; cols?: 1 | 2 | 3 }) {
  const t = await getTranslations('AdminPages');
  return (
    <dl
      className={`grid gap-x-8 gap-y-4 ${cols === 3 ? 'sm:grid-cols-3' : cols === 2 ? 'sm:grid-cols-2' : ''}`}
    >
      {items.map(([k, v], i) => (
        <div key={i} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{k}</dt>
          <dd className={`mt-1 text-sm break-words whitespace-pre-wrap ${v ? '' : 'text-muted-foreground'}`}>
            {v || t('none')}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Table cell classes, shared so every console table lines up with the overview queue. */
export const tbl = {
  table: 'w-full text-left text-sm',
  head: 'text-xs text-muted-foreground',
  headRow: 'border-b border-border',
  th: 'py-2 pr-4 font-normal whitespace-nowrap first:pl-5 last:pr-5',
  body: 'divide-y divide-border',
  row: 'transition-colors hover:bg-secondary/50',
  td: 'py-2.5 pr-4 align-top first:pl-5 last:pr-5',
};

const STATE_TONE: Record<string, keyof typeof TONES> = {
  UNDER_REVIEW: 'ink',
  APPROVED: 'signal',
  CHANGES_REQUESTED: 'amber',
  SUSPENDED: 'danger',
  REJECTED: 'danger',
};

/** A project's admission state, as text with a tone (never colour alone). */
export async function StatePill({ state }: { state: string }) {
  const t = await getTranslations('Admin.state');
  return <Pill tone={STATE_TONE[state] ?? 'neutral'}>{t(state)}</Pill>;
}
