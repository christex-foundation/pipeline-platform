import { CompanyProfileBody, IdParams } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

/** The company's answers and its stage (project team only). `profile` is null until someone has answered. */
export const GET = apiHandler({ params: IdParams }, async ({ actor, params, services }) => ({
  body: await services.companyProfile.get(actor, params.id),
}));

/** Save the answers. Fields left out keep their value; null clears one. */
export const PUT = apiHandler(
  { params: IdParams, body: CompanyProfileBody },
  async ({ actor, params, body, services, meta }) => ({
    body: await services.companyProfile.save(actor, params.id, body, meta),
  }),
);
