'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useSyncExternalStore } from 'react';
import { GuidedTour, type GuidedTourStep, visibleTourTarget } from '@/components/guided-tour';

const projectSteps: Record<string, readonly GuidedTourStep[]> = {
  first: [
    { target: '[data-project-tour="navigation"]', copy: 'first.tabs', side: 'bottom' },
    { target: '[data-project-tour="setup-progress"]', copy: 'first.readiness', side: 'bottom' },
    { target: '[data-project-tour="setup-start"]', copy: 'first.start', side: 'bottom' },
  ],
  overview: [
    { target: '[data-project-tour="navigation"]', copy: 'tabs.overview.navigation', side: 'bottom' },
    {
      target: '[data-project-tour="overview-summary"]',
      copy: 'tabs.overview.readiness',
      side: 'bottom',
    },
    { target: '[data-project-tour="overview-indicators"]', copy: 'tabs.overview.indicators', side: 'top' },
    { target: '[data-project-tour="overview-next"]', copy: 'tabs.overview.next', side: 'left' },
  ],
  roadmap: [
    { target: '[data-project-tour="navigation"]', copy: 'tabs.roadmap.navigation', side: 'bottom' },
    { target: '[data-project-tour="roadmap-intro"]', copy: 'tabs.roadmap.intro', side: 'bottom' },
    { target: '[data-project-tour="roadmap-stages"]', copy: 'tabs.roadmap.stages', side: 'bottom' },
    { target: '[data-project-tour="roadmap-tasks"]', copy: 'tabs.roadmap.tasks', side: 'top' },
  ],
  application: [
    { target: '[data-project-tour="navigation"]', copy: 'tabs.application.navigation', side: 'bottom' },
    {
      target: '[data-project-tour="application-checklist"]',
      copy: 'tabs.application.checklist',
      side: 'left',
    },
    { target: '[data-project-tour="application-answers"]', copy: 'tabs.application.answers', side: 'top' },
  ],
  showcase: [
    { target: '[data-project-tour="navigation"]', copy: 'tabs.showcase.navigation', side: 'bottom' },
    { target: '[data-project-tour="showcase-intro"]', copy: 'tabs.showcase.intro', side: 'bottom' },
    { target: '[data-project-tour="showcase-upload"]', copy: 'tabs.showcase.upload', side: 'bottom' },
    { target: '[data-project-tour="showcase-media"]', copy: 'tabs.showcase.media', side: 'top' },
  ],
  updates: [
    { target: '[data-project-tour="navigation"]', copy: 'tabs.updates.navigation', side: 'bottom' },
    { target: '[data-project-tour="updates-intro"]', copy: 'tabs.updates.intro', side: 'bottom' },
    { target: '[data-project-tour="updates-history"]', copy: 'tabs.updates.history', side: 'top' },
  ],
  rewards: [
    { target: '[data-project-tour="navigation"]', copy: 'tabs.rewards.navigation', side: 'bottom' },
    { target: '[data-project-tour="rewards-intro"]', copy: 'tabs.rewards.intro', side: 'bottom' },
    { target: '[data-project-tour="rewards-propose"]', copy: 'tabs.rewards.propose', side: 'bottom' },
    { target: '[data-project-tour="rewards-commitments"]', copy: 'tabs.rewards.commitments', side: 'top' },
  ],
  settings: [
    { target: '[data-project-tour="navigation"]', copy: 'tabs.settings.navigation', side: 'bottom' },
    { target: '[data-project-tour="settings-team"]', copy: 'tabs.settings.team', side: 'bottom' },
    {
      target: '[data-project-tour="settings-repositories"]',
      copy: 'tabs.settings.repositories',
      side: 'top',
    },
  ],
};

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
    () => (steps?.filter(({ target }) => target && visibleTourTarget(target)).length ?? 0) >= 3,
    () => false,
  );
  const claimCurrent = useCallback(() => claim(tourKey), [claim, tourKey]);
  if (!ready || !steps) return null;

  return (
    <GuidedTour
      key={pathname}
      namespace="Project.tour"
      tourKey={tourKey}
      steps={steps}
      autoStart
      claim={claimCurrent}
    />
  );
}
