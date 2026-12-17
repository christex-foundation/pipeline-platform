import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_TOKEN_MAX, API_TOKEN_TTL_MS, createApiTokenService } from '../src';
import { startHarness, type Harness } from './harness';

let h: Harness;
beforeAll(async () => {
  h = await startHarness();
});
afterAll(() => h?.stop());

const svc = () => createApiTokenService(h);

describe('api tokens', () => {
  it('shows the token once, stores only its hash, and resolves it to a scoped, non-staff actor', async () => {
    const u = await h.user('tok-admin@example.org', ['ADMIN']);
    const created = await svc().create(u, { name: 'Claude', scopes: ['read', 'read'] });
    expect(created.token).toMatch(/^raydr_/);
    expect(created.scopes).toEqual(['read']);
    const row = await h.prisma.apiToken.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.tokenHash).toBe(h.tokens.hash(created.token));
    expect((await svc().list(u))[0]).not.toHaveProperty('token');

    const actor = await svc().actorForToken(created.token);
    expect(actor).toEqual({ kind: 'user', userId: u.userId, platformRoles: [], tokenScopes: ['read'] });
    expect(
      await h.prisma.auditEvent.count({ where: { action: 'api_token.create', targetId: u.userId } }),
    ).toBe(1);
  });

  it('rejects unknown, expired, revoked tokens and suspended users', async () => {
    const u = await h.user('tok-life@example.org');
    expect(await svc().actorForToken(undefined)).toEqual({ kind: 'anonymous' });
    expect(await svc().actorForToken('raydr_nope')).toEqual({ kind: 'anonymous' });

    const a = await svc().create(u, { name: 'a', scopes: ['read'] });
    await svc().revoke(u, a.id);
    expect(await svc().actorForToken(a.token)).toEqual({ kind: 'anonymous' });

    const b = await svc().create(u, { name: 'b', scopes: ['read'] });
    await h.prisma.user.update({ where: { id: u.userId }, data: { status: 'SUSPENDED' } });
    expect(await svc().actorForToken(b.token)).toEqual({ kind: 'anonymous' });
    await h.prisma.user.update({ where: { id: u.userId }, data: { status: 'ACTIVE' } });

    h.advance(API_TOKEN_TTL_MS + 1000);
    expect(await svc().actorForToken(b.token)).toEqual({ kind: 'anonymous' });
  });

  it('only a browser session manages tokens, only your own, up to the limit', async () => {
    const u = await h.user('tok-own@example.org');
    const other = await h.user('tok-other@example.org');
    const t = await svc().create(u, { name: 'x', scopes: ['read', 'tasks:write'] });
    const tokenActor = await svc().actorForToken(t.token);
    await expect(svc().create(tokenActor, { name: 'y', scopes: ['read'] })).rejects.toThrow(
      'api_token.session_required',
    );
    await expect(svc().revoke(other, t.id)).rejects.toThrow('api_token.not_found');
    for (let i = 1; i < API_TOKEN_MAX; i++) await svc().create(u, { name: `n${i}`, scopes: ['read'] });
    await expect(svc().create(u, { name: 'over', scopes: ['read'] })).rejects.toThrow('api_token.limit');
  });
});
