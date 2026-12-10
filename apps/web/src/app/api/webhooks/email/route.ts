import { createHmac, timingSafeEqual } from 'node:crypto';
import { EmailEventBody } from '@pipeline/contracts';
import { verifyResendWebhook } from '@pipeline/integrations/security';
import { getContainer } from '@/server/container';
import { webhookLimit } from '@/server/webhook-limit';

export const runtime = 'nodejs';

const badSignature = () => Response.json({ error: { code: 'webhook.bad_signature' } }, { status: 401 });
const RESEND_TYPES = { 'email.bounced': 'bounce', 'email.complained': 'complaint' } as const;

/**
 * Bounce and complaint events. Two signed formats:
 * - Resend (Svix headers, RESEND_WEBHOOK_SECRET): `email.bounced` and `email.complained`; other events are ignored.
 * - Generic, for self-hosters or a relay (EMAIL_WEBHOOK_SECRET):
 *   `x-pipeline-signature: sha256=<hex HMAC-SHA256 of the raw body>` over `{ type, email, messageId? }`.
 */
export async function POST(req: Request) {
  const limited = await webhookLimit(req);
  if (limited) return limited;
  const raw = await req.text();
  const notifications = getContainer().services.notifications;

  if (req.headers.has('svix-signature')) {
    const ok = verifyResendWebhook(process.env.RESEND_WEBHOOK_SECRET ?? '', raw, {
      id: req.headers.get('svix-id'),
      timestamp: req.headers.get('svix-timestamp'),
      signature: req.headers.get('svix-signature'),
    });
    if (!ok) return badSignature();
    let events;
    try {
      const e = JSON.parse(raw) as {
        type: keyof typeof RESEND_TYPES;
        data?: { email_id?: string; to?: string[] };
      };
      const type = RESEND_TYPES[e.type];
      events = type
        ? (e.data?.to ?? []).map((email) =>
            EmailEventBody.parse({ type, email, messageId: e.data?.email_id }),
          )
        : [];
    } catch {
      return Response.json({ error: { code: 'request.invalid_body' } }, { status: 422 });
    }
    for (const event of events) await notifications.recordBounce(event);
    return Response.json({ ok: true });
  }

  const secret = process.env.EMAIL_WEBHOOK_SECRET;
  const given = Buffer.from(req.headers.get('x-pipeline-signature') ?? '');
  const expected = Buffer.from(
    `sha256=${createHmac('sha256', secret ?? '')
      .update(raw)
      .digest('hex')}`,
  );
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) return badSignature();
  let body;
  try {
    body = EmailEventBody.parse(JSON.parse(raw));
  } catch {
    return Response.json({ error: { code: 'request.invalid_body' } }, { status: 422 });
  }
  await notifications.recordBounce(body);
  return Response.json({ ok: true });
}
