import { IdParams, PlaybookEntryBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

export const PATCH = apiHandler(
  { params: IdParams, body: PlaybookEntryBody },
  async ({ actor, params, body, services, meta }) => ({
    body: await services.playbook.updateDraft(actor, params.id, body, meta),
  }),
);
