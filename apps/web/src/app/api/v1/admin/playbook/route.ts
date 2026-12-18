import { PlaybookEntryCreateBody } from '@pipeline/contracts';
import { apiHandler } from '@/server/apiHandler';

export const runtime = 'nodejs';

export const POST = apiHandler({ body: PlaybookEntryCreateBody }, async ({ actor, body, services, meta }) => {
  const { key, ...fields } = body;
  return { status: 201, body: await services.playbook.createDraft(actor, key, fields, meta) };
});
