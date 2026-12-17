import { GuidedTour, type GuidedTourStep } from '@/components/guided-tour';
import { claimWorkspaceTour } from './actions';

const steps: readonly GuidedTourStep[] = [
  { target: '[data-workspace-tour="projects"]', copy: 'projects', side: 'bottom' },
  { target: '[data-workspace-tour="organizations"]', copy: 'organizations', side: 'bottom' },
  // Only one navigation control is visible at each breakpoint.
  { target: 'aside [data-workspace-tour="profile"]', copy: 'profile', side: 'right' },
  { target: '#workspace-menu', copy: 'mobileProfile', side: 'bottom' },
  { target: '[data-workspace-tour="funding"]', copy: 'funding', side: 'top' },
];

export function WorkspaceTour({ offerTour }: { offerTour: boolean }) {
  return (
    <GuidedTour
      namespace="Workspace.tour"
      tourKey="workspace"
      steps={steps}
      autoStart={offerTour}
      claim={claimWorkspaceTour}
    />
  );
}
