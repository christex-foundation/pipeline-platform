import { ApiTokenCreateBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

export const GET = apiHandler({}, async ({ actor, services }) => ({
  body: await services.apiTokens.list(actor),
}));

/** The token is in this response only; Raydr keeps just its hash. */
export const POST = apiHandler({ body: ApiTokenCreateBody }, async ({ actor, body, services, meta }) => ({
  status: 201,
  body: await services.apiTokens.create(actor, body, meta),
  headers: { 'cache-control': 'no-store' },
}));
