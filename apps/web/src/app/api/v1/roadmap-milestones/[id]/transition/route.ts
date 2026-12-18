import { IdParams, RoadmapMilestoneTransitionBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** Accept a suggestion, mark a milestone done, dismiss it or reopen it. */
export const POST = apiHandler(
  { params: IdParams, body: RoadmapMilestoneTransitionBody },
  async ({ actor, params, body, services, meta }) => ({
    body: await services.roadmaps.transitionMilestone(actor, params.id, body.to, body.reason, meta),
  }),
);
