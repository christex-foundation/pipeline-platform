import { IdParams } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** The founder asks for suggestions for this stage: playbook entries now, the Business Agent shortly after. */
export const POST = apiHandler({ params: IdParams }, async ({ actor, params, services, meta }) => ({
  body: await services.roadmaps.requestSuggestions(actor, params.id, meta),
}));
