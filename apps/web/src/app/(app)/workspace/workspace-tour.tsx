import { getTranslations } from 'next-intl/server';
import { GuidedTour, type GuidedTourStep } from '@/components/guided-tour';
import { claimWorkspaceTour } from './actions';

const steps: readonly GuidedTourStep[] = [
  { target: '[data-workspace-tour="projects"]', copy: 'projects', side: 'bottom' },
  { target: '[data-workspace-tour="organizations"]', copy: 'organizations', side: 'bottom' },
  { target: '[data-workspace-tour="profile"]', copy: 'profile', side: 'right' },
  { copy: 'funding' },
];

export async function WorkspaceTour({ offerTour }: { offerTour: boolean }) {
  const t = await getTranslations('Workspace.tour');
  return (
    <GuidedTour
      namespace="Workspace.tour"
      tourKey="workspace"
      steps={steps}
      autoStart={offerTour}
      claim={claimWorkspaceTour}
      buttonLabel={t('open')}
    />
  );
}
