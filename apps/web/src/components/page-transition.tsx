'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition, type ReactNode } from 'react';

/**
 * Page changes as a view transition: the old page lifts and fades, the new one rises in (globals.css, `.page-out`
 * and `.page-in`). Keyed by path, so only a real navigation animates; filters, form refreshes and search params stay
 * put. Browsers without view transitions just swap the page.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition key={usePathname()} enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
