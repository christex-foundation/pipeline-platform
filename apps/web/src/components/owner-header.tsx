import { BadgeCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Avatar } from './avatar';

/**
 * The top of a public owner page, for a person or an organization: who they are and how to share them on the left,
 * their counts as a column on the right.
 */
export function OwnerHeader({
  eyebrow,
  verified,
  name,
  sub,
  about,
  avatar,
  person,
  stats,
  actions,
}: {
  /** Names the header for assistive tech, e.g. "Organization". */
  eyebrow: string;
  /** Shown as a marigold mark beside the name line, e.g. "Verified organization". */
  verified?: string;
  name: string;
  sub?: ReactNode;
  about?: string | null;
  avatar?: string | null;
  /** People get their photo or Dit; organizations their initial. */
  person?: boolean;
  stats: { label: string; value: number }[];
  actions: ReactNode;
  /** Kept for callers; the header no longer draws a pattern. */
  seed?: number;
}) {
  return (
    <header aria-label={eyebrow} className="border-b border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 sm:py-16 lg:grid-cols-12 lg:items-end">
        <div className="min-w-0 animate-rise lg:col-span-8">
          <div className="flex items-center gap-5 sm:gap-6">
            {person ? (
              <Avatar src={avatar} size={96} className="size-16! ring-1 ring-border sm:size-24!" />
            ) : (
              <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-foreground font-display text-2xl text-background sm:size-24 sm:text-4xl">
                <span aria-hidden>{name.charAt(0).toUpperCase()}</span>
              </span>
            )}
            <div className="min-w-0">
              <h1 className="text-[length:var(--text-display-s)] leading-[1.05]">{name}</h1>
              {(sub || verified) && (
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                  {sub && <span>{sub}</span>}
                  {verified && (
                    <span className="inline-flex items-center gap-1.5 text-sm text-signal-text">
                      <BadgeCheck aria-hidden className="size-4" />
                      {verified}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
          {about && <p className="lead mt-8 max-w-[60ch] text-ink-2">{about}</p>}
          <div className="mt-8 flex flex-wrap items-center gap-2">{actions}</div>
        </div>
        {stats.length > 0 && (
          <dl className="flex animate-rise gap-10 [animation-delay:120ms] lg:col-span-4 lg:justify-end">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse border-l-2 border-signal pl-4">
                <dt className="mt-2 text-sm text-muted-foreground">{s.label}</dt>
                <dd className="font-display text-4xl leading-none sm:text-5xl" data-num>
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </header>
  );
}
