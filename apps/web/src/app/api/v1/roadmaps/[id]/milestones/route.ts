import { IdParams, RoadmapMilestoneCreateBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** Add a milestone to a roadmap. */
export const POST = apiHandler(
  { params: IdParams, body: RoadmapMilestoneCreateBody },
  async ({ actor, params, body, services, meta }) => ({
    status: 201,
    body: await services.roadmaps.addMilestone(actor, params.id, body, meta),
  }),
);
