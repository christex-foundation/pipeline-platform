'use server';

import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';

const PROJECT_TOUR_KEYS = new Set([
  'project.overview',
  'project.roadmap',
  'project.application',
  'project.showcase',
  'project.updates',
  'project.rewards',
  'project.settings',
]);

export async function claimWorkspaceTour() {
  const actor = await currentActor();
  return actor.kind === 'user' && getContainer().services.identity.claimWorkspaceTour(actor);
}

export async function claimProjectTour(projectId: string, tourKey: string) {
  if (tourKey === 'project.first') {
    const actor = await currentActor();
    return actor.kind === 'user' && getContainer().services.projects.claimFirstProjectTour(actor, projectId);
  }
  if (!PROJECT_TOUR_KEYS.has(tourKey)) return false;
  const actor = await currentActor();
  return actor.kind === 'user' && getContainer().services.identity.claimTour(actor, tourKey);
}
