import { IdParams, RoadmapCreateBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** The project's roadmaps by stage, with milestones and their tasks (project team only). */
export const GET = apiHandler({ params: IdParams }, async ({ actor, params, services }) => ({
  body: await services.roadmaps.list(actor, params.id),
}));

/** Add a roadmap for a stage. The project's first one becomes its current stage. */
export const POST = apiHandler(
  { params: IdParams, body: RoadmapCreateBody },
  async ({ actor, params, body, services, meta }) => ({
    status: 201,
    body: await services.roadmaps.create(actor, params.id, body, meta),
  }),
);
