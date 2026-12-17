import { GuidedTour } from '@/components/guided-tour';
import { workspaceSteps } from '@/lib/tour-steps';
import { claimWorkspaceTour } from './actions';

export function WorkspaceTour({ offerTour }: { offerTour: boolean }) {
  return (
    <GuidedTour tourKey="workspace" steps={workspaceSteps} autoStart={offerTour} claim={claimWorkspaceTour} />
  );
}
