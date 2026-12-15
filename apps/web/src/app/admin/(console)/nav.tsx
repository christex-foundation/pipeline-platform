'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export type NavItem = { href: string; label: string; icon?: ReactNode; exact?: boolean; count?: number };

/** The console sidebar: one marigold edge on the current section, and how many items wait in each queue. */
export function AdminNav({
  groups,
  label,
}: {
  groups: { title?: string; items: NavItem[] }[];
  label: string;
}) {
  const path = usePathname();
  const active = (i: NavItem) =>
    i.exact ? path === i.href : path === i.href || path.startsWith(`${i.href}/`);
  return (
    <nav aria-label={label} className="space-y-5">
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.title && <p className="px-3 pb-1.5 text-xs text-muted-foreground">{g.title}</p>}
          <ul className="space-y-px">
            {g.items.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={active(i) ? 'page' : undefined}
                  className="flex items-center gap-2.5 rounded-control border-l-2 border-transparent px-3 py-1.5 text-sm text-muted-foreground transition-colors duration-(--dur-micro) hover:bg-secondary/60 hover:text-foreground aria-[current=page]:border-signal aria-[current=page]:bg-secondary aria-[current=page]:font-semibold aria-[current=page]:text-foreground pointer-coarse:py-3 [&_svg]:size-4 [&_svg]:shrink-0"
                >
                  {i.icon}
                  <span className="min-w-0 flex-1 truncate">{i.label}</span>
                  {!!i.count && (
                    <span
                      data-num
                      className="min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] leading-5 font-medium text-primary-foreground"
                    >
                      {i.count}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
