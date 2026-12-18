import { IdParams, RoadmapUpdateBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** Edit a roadmap's title or goal (optimistic on `revision`). */
export const PATCH = apiHandler(
  { params: IdParams, body: RoadmapUpdateBody },
  async ({ actor, params, body, services, meta }) => {
    const { revision, ...fields } = body;
    return { body: await services.roadmaps.update(actor, params.id, revision, fields, meta) };
  },
);
