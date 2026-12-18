import { IdParams, MilestoneVerificationDecisionBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** A reviewer verifies a finished milestone's evidence or asks for more. */
export const POST = apiHandler(
  { params: IdParams, body: MilestoneVerificationDecisionBody },
  async ({ actor, params, body, services, meta }) => ({
    body: await services.roadmaps.decideVerification(actor, params.id, body.decision, body.reason, meta),
  }),
);
