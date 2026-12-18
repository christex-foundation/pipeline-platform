import { IdParams, RoadmapActivateBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** Move the project to this stage. Returns the milestones the stage being left still had open. */
export const POST = apiHandler(
  { params: IdParams, body: RoadmapActivateBody },
  async ({ actor, params, body, services, meta }) => ({
    body: await services.roadmaps.activate(actor, params.id, body, meta),
  }),
);
