import { createHash, createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadIntegrationsConfig } from '../src/config';
import { verifyResendWebhook } from '../src/security';
import { createCloudinaryObjectStorage } from '../src/storage/cloudinary';

/** An in-memory stand-in for Cloudinary that checks signatures the way the real API documents them. */
function fakeCloudinary(secret: string) {
  const objects = new Map<string, Blob>();
  const digest = (s: string) => createHash('sha256').update(s + secret);
  const fetchFake = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.host === 'api.test') {
      const form = init!.body as FormData;
      const toSign = [...form.keys()]
        .filter((k) => !['file', 'api_key', 'signature'].includes(k))
        .sort()
        .map((k) => `${k}=${form.get(k)}`)
        .join('&');
      if (form.get('signature') !== digest(toSign).digest('hex'))
        return Response.json({ error: { message: 'Invalid Signature' } }, { status: 401 });
      const id = String(form.get('public_id'));
      if (url.pathname.endsWith('/raw/upload')) objects.set(id, form.get('file') as Blob);
      else objects.delete(id);
      return Response.json({ result: 'ok' });
    }
    const [, sig, key] = /\/demo\/raw\/authenticated\/s--(.{8})--\/(.+)$/.exec(url.pathname)!;
    if (sig !== digest(key!).digest('base64url').slice(0, 8)) return new Response(null, { status: 401 });
    const blob = objects.get(key!);
    if (!blob) return new Response(null, { status: 404 });
    return new Response(init?.method === 'HEAD' ? null : blob, {
      headers: { 'content-type': blob.type, 'content-length': String(blob.size) },
    });
  }) as typeof fetch;
  return fetchFake;
}

describe('ObjectStorage: cloudinary (signed API fake)', () => {
  const storage = createCloudinaryObjectStorage({
    cloudName: 'demo',
    apiKey: 'key',
    apiSecret: 'secret',
    apiBaseUrl: 'https://api.test',
    deliveryBaseUrl: 'https://res.test',
    fetch: fakeCloudinary('secret'),
  });

  it('puts, heads, downloads through a signed URL and deletes', async () => {
    const key = 'avatars/u1/a1.webp';
    await storage.put(key, new TextEncoder().encode('image bytes'), 'image/webp');
    expect(await storage.head(key)).toEqual({ contentType: 'image/webp', contentLength: 11 });
    const res = await fakeCloudinary('secret')(await storage.presignDownload(key), { method: 'HEAD' });
    expect(res.status).toBe(404); // a different account has no such object, but accepts the signature
    await storage.delete(key);
    expect(await storage.head(key)).toBeNull();
  });

  it('fails loudly when the API rejects the call', async () => {
    const wrong = createCloudinaryObjectStorage({
      cloudName: 'demo',
      apiKey: 'key',
      apiSecret: 'not-the-secret',
      apiBaseUrl: 'https://api.test',
      fetch: fakeCloudinary('secret'),
    });
    await expect(wrong.put('k.webp', new Uint8Array(1), 'image/webp')).rejects.toThrow(/Invalid Signature/);
  });
});

describe('provider config', () => {
  it('reads Cloudinary credentials from CLOUDINARY_URL and requires it', () => {
    expect(
      loadIntegrationsConfig({ STORAGE_PROVIDER: 'cloudinary', CLOUDINARY_URL: 'cloudinary://k:s@demo' })
        .storage,
    ).toEqual({ provider: 'cloudinary', cloudName: 'demo', apiKey: 'k', apiSecret: 's' });
    expect(() => loadIntegrationsConfig({ STORAGE_PROVIDER: 'cloudinary' })).toThrow(/CLOUDINARY_URL/);
    expect(() => loadIntegrationsConfig({ EMAIL_PROVIDER: 'resend' })).toThrow(/RESEND_API_KEY/);
  });
});

describe('verifyResendWebhook', () => {
  const key = Buffer.from('webhook-signing-key');
  const secret = `whsec_${key.toString('base64')}`;
  const body = '{"type":"email.bounced"}';
  const now = 1_800_000_000_000;
  const ts = String(now / 1000);
  const sign = (b: string) => `v1,${createHmac('sha256', key).update(`msg_1.${ts}.${b}`).digest('base64')}`;
  const headers = (signature: string, timestamp = ts) => ({ id: 'msg_1', timestamp, signature });

  it('accepts a valid signature, including one among several', () => {
    expect(verifyResendWebhook(secret, body, headers(sign(body)), now)).toBe(true);
    expect(verifyResendWebhook(secret, body, headers(`v1,AAAA ${sign(body)}`), now)).toBe(true);
  });
  it('rejects a tampered body, a stale timestamp and a missing secret', () => {
    expect(verifyResendWebhook(secret, body + ' ', headers(sign(body)), now)).toBe(false);
    expect(verifyResendWebhook(secret, body, headers(sign(body)), now + 301_000)).toBe(false);
    expect(verifyResendWebhook('', body, headers(sign(body)), now)).toBe(false);
  });
});
