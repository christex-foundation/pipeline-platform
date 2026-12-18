import { IdParams, RoadmapMilestoneUpdateBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** Edit a roadmap milestone, its document link or its current number (optimistic on `revision`). */
export const PATCH = apiHandler(
  { params: IdParams, body: RoadmapMilestoneUpdateBody },
  async ({ actor, params, body, services, meta }) => {
    const { revision, ...fields } = body;
    return { body: await services.roadmaps.updateMilestone(actor, params.id, revision, fields, meta) };
  },
);
