import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Dit } from '@/components/brand/dit';

/** GitHub's "Box": a bordered list with a tinted header carrying an icon, a title and a counter. */
export function Box({
  Icon,
  title,
  counter,
  empty,
  more,
  children,
}: {
  Icon: LucideIcon;
  title: string;
  counter?: string;
  empty: string;
  more?: { href: string; label: string };
  children: ReactNode[];
}) {
  return (
    <div className="overflow-hidden rounded-card border border-border">
      <div className="flex items-center justify-between gap-3 border-b border-border bg-paper-2 px-4 py-2.5">
        <h3 className="flex items-center gap-2 text-sm font-medium">
          <Icon aria-hidden className="size-4 text-muted-foreground" />
          {title}
          {counter && (
            <span className="rounded-full bg-rule px-2 py-px text-xs font-normal text-muted-foreground tabular-nums">
              {counter}
            </span>
          )}
        </h3>
        {more && (
          <a
            href={more.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground hover:text-signal-text"
          >
            {more.label}
          </a>
        )}
      </div>
      {children.length ? (
        <ul className="divide-y divide-border">{children}</ul>
      ) : (
        <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
          <Dit crop="face" animate={false} className="size-9 opacity-80" />
          <p className="text-sm text-muted-foreground">{empty}</p>
        </div>
      )}
    </div>
  );
}

export function Row({
  lead,
  href,
  title,
  meta,
  trail,
}: {
  lead: ReactNode;
  /** A link out (opens in a new tab); rows without one are plain text. */
  href?: string;
  title: string;
  meta: string;
  trail?: ReactNode;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-paper-3">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center">{lead}</span>
      <div className="min-w-0 flex-1">
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-sm font-medium hover:text-signal-text"
          >
            {title}
          </a>
        ) : (
          <p className="truncate text-sm font-medium">{title}</p>
        )}
        <p className="mt-0.5 text-xs text-muted-foreground">{meta}</p>
      </div>
      {trail && <span className="shrink-0 max-sm:hidden">{trail}</span>}
    </li>
  );
}
