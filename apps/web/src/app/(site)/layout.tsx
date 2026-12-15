import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { SignalField } from '@/components/brand/signal-field';
import { PageTransition } from '@/components/page-transition';
import { SiteHeader } from '@/components/site-header';

/** The public site and workspace chrome. The admin console has its own shell (app/admin). */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SignalField />
      <SiteHeader />
      <div id="main" className="flex-1">
        <PageTransition>{children}</PageTransition>
      </div>
      <SiteFooter />
    </>
  );
}
