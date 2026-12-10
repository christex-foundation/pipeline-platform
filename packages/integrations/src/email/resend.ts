import type { EmailMessage, EmailProvider } from '@pipeline/domain';

export class ResendEmailError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(`Resend email send failed (${status}): ${message}`);
  }
  /** 429 rate limit and 5xx are worth retrying; the rest are permanent. */
  get retryable() {
    return this.status === 429 || this.status >= 500;
  }
}

/** Resend over REST: POST /emails with an API key that has sending access. */
export function createResendEmailProvider(cfg: {
  apiKey: string;
  from: string;
  baseUrl?: string;
  fetch?: typeof fetch;
}): EmailProvider {
  const url = `${cfg.baseUrl ?? 'https://api.resend.com'}/emails`;
  const doFetch = cfg.fetch ?? fetch;
  return {
    name: 'resend',
    async send(msg: EmailMessage) {
      const res = await doFetch(url, {
        method: 'POST',
        headers: { authorization: `Bearer ${cfg.apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: cfg.from,
          to: msg.to,
          subject: msg.subject,
          text: msg.text,
          ...(msg.html ? { html: msg.html } : {}),
          ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
          ...(msg.headers ? { headers: msg.headers } : {}),
        }),
      });
      const body = (await res.json().catch(() => null)) as { id?: string; message?: string } | null;
      if (!res.ok || !body?.id) throw new ResendEmailError(res.status, body?.message ?? 'unknown error');
      return { messageId: body.id };
    },
  };
}
