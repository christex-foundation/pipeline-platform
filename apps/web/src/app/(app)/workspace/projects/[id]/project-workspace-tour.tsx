'use client';

import { usePathname } from 'next/navigation';
import { useCallback } from 'react';
import { GuidedTour, type GuidedTourStep } from '@/components/guided-tour';

const projectSteps: Record<string, readonly GuidedTourStep[]> = {
  overview: [
    { target: '[data-project-tour="navigation"]', copy: 'tabs.overview.navigation', side: 'bottom' },
    {
      target: '[data-project-tour="overview-summary"]',
      copy: 'tabs.overview.readiness',
      side: 'bottom',
    },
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

const tourKeys: Record<string, string> = {
  overview: 'project.overview',
  roadmap: 'project.roadmap',
  application: 'project.application',
  showcase: 'project.showcase',
  updates: 'project.updates',
  rewards: 'project.rewards',
  settings: 'project.settings',
};

export function ProjectWorkspaceTour({ claim }: { claim: (tourKey: string) => Promise<boolean> }) {
  const pathname = usePathname();
  const match = pathname.match(
    /^\/workspace\/projects\/[^/]+(?:\/(roadmap|application|showcase|updates|rewards|settings))?$/,
  );
  const tab = match?.[1] ?? (match ? 'overview' : null);
  const tourKey = tab && tourKeys[tab];
  const steps = tab && projectSteps[tab];
  const claimCurrent = useCallback(
    () => (tourKey ? claim(tourKey) : Promise.resolve(false)),
    [claim, tourKey],
  );
  if (!tourKey || !steps) return null;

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
