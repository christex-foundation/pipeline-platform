import { IdParams, PlaybookActionBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** Publish a draft, retire a published entry, or start the next version as a draft. */
export const POST = apiHandler(
  { params: IdParams, body: PlaybookActionBody },
  async ({ actor, params, body, services, meta }) => ({
    body: await services.playbook[body.action](actor, params.id, meta),
  }),
);
