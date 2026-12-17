'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useSyncExternalStore } from 'react';
import { GuidedTour, visibleTourTarget } from '@/components/guided-tour';
import { projectSteps } from '@/lib/tour-steps';

// The layout can mount before the tab's streamed content. Never claim a navigation-only tour.
function watchTabContent(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.querySelector('main') ?? document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden', 'style', 'class'],
  });
  window.addEventListener('resize', notify);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', notify);
  };
}

export function ProjectWorkspaceTour({
  claim,
  draft,
  tabPaths,
  base,
}: {
  claim: (tourKey: string) => Promise<boolean>;
  draft: boolean;
  tabPaths: string[];
  base: string;
}) {
  const pathname = usePathname();
  // A draft introduces setup. Keep the full Overview tour for the assessed dashboard.
  const tab = pathname === base ? (draft ? 'first' : 'overview') : pathname.slice(base.length + 1);
  const steps = tabPaths.includes(pathname) ? projectSteps[tab] : undefined;
  const tourKey = 'project.' + tab;
  const ready = useSyncExternalStore(
    watchTabContent,
    () => (steps?.filter(({ target }) => visibleTourTarget(target)).length ?? 0) >= 3,
    () => false,
  );
  const claimCurrent = useCallback(() => claim(tourKey), [claim, tourKey]);
  if (!ready || !steps) return null;

  return <GuidedTour key={pathname} tourKey={tourKey} steps={steps} autoStart claim={claimCurrent} />;
}
