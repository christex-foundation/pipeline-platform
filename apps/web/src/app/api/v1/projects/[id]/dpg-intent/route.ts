import { DpgIntentBody, IdParams } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** Does the owner plan to apply to the DPG Registry? A change starts a new check. */
export const PUT = apiHandler(
  { params: IdParams, body: DpgIntentBody },
  async ({ actor, params, body, services, meta }) => ({
    body: await services.assessment.setDpgIntent(actor, params.id, body.intent, meta),
  }),
);
