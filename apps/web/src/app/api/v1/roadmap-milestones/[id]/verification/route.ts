import { IdParams, MilestoneVerificationRequestBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** The founder sends evidence for a finished milestone and asks Raydr to check it. */
export const POST = apiHandler(
  { params: IdParams, body: MilestoneVerificationRequestBody },
  async ({ actor, params, body, services, meta }) => ({
    body: await services.roadmaps.requestVerification(actor, params.id, body, meta),
  }),
);
