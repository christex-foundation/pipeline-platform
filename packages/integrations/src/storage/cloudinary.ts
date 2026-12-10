import { createHash } from 'node:crypto';
import type { ObjectStorage } from '@pipeline/domain';

export type CloudinaryStorageConfig = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  apiBaseUrl?: string;
  deliveryBaseUrl?: string;
  fetch?: typeof fetch;
};

/**
 * Cloudinary as a private object store: every object is a `raw` asset (bytes stored as given, key kept
 * verbatim) of type `authenticated`, so it is only reachable through a signed URL.
 */
export function createCloudinaryObjectStorage(cfg: CloudinaryStorageConfig): ObjectStorage {
  const api = `${cfg.apiBaseUrl ?? 'https://api.cloudinary.com'}/v1_1/${cfg.cloudName}/raw`;
  const delivery = `${cfg.deliveryBaseUrl ?? 'https://res.cloudinary.com'}/${cfg.cloudName}/raw/authenticated`;
  const doFetch = cfg.fetch ?? fetch;
  // SHA-256: Cloudinary validates SHA-1 and SHA-256 signatures alike, with no account setting needed.
  const digest = (s: string) => createHash('sha256').update(s + cfg.apiSecret);

  /** Upload API call, signed as documented: a hash of the sorted `k=v&…` params plus the API secret. */
  async function call(action: 'upload' | 'destroy', params: Record<string, string>, file?: Blob) {
    const signed: Record<string, string> = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
    const toSign = Object.keys(signed)
      .sort()
      .map((k) => `${k}=${signed[k]}`)
      .join('&');
    const form = new FormData();
    for (const [k, v] of Object.entries(signed)) form.set(k, v);
    form.set('api_key', cfg.apiKey);
    form.set('signature', digest(toSign).digest('hex'));
    if (file) form.set('file', file);
    const res = await doFetch(`${api}/${action}`, { method: 'POST', body: form });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      throw new Error(
        `Cloudinary ${action} failed (${res.status}): ${body?.error?.message ?? 'unknown error'}`,
      );
    }
  }

  // Signed delivery URL: `s--<first 8 chars of base64url(sha256(path + secret))>--`.
  const url = (key: string) => `${delivery}/s--${digest(key).digest('base64url').slice(0, 8)}--/${key}`;

  return {
    // shortcut: no browser-direct uploads (nothing uses them yet); add Cloudinary's signed form upload when one does.
    async presignUpload() {
      throw new Error('presigned uploads are not supported by the Cloudinary adapter');
    },
    async put(key, body, contentType) {
      await call(
        'upload',
        { public_id: key, type: 'authenticated', overwrite: 'true', invalidate: 'true' },
        new Blob([body as Uint8Array<ArrayBuffer>], { type: contentType }),
      );
    },
    // shortcut: this URL does not expire (expiring ones need Cloudinary's paid token auth); callers fetch it
    // server-side and never hand it to a browser. Revisit before giving a download URL to a client.
    presignDownload: async (key) => url(key),
    async head(key) {
      const res = await doFetch(url(key), { method: 'HEAD' });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Cloudinary head failed (${res.status})`);
      const length = res.headers.get('content-length');
      return {
        contentType: res.headers.get('content-type') ?? undefined,
        contentLength: length ? Number(length) : undefined,
      };
    },
    async delete(key) {
      await call('destroy', { public_id: key, type: 'authenticated', invalidate: 'true' });
    },
  };
}
