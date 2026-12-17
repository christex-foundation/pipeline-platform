import type { UnitOfWork } from '@pipeline/db';
import type { Clock } from '../ports/clock';
import type { Tokens } from '../ports/security';
import { ANONYMOUS, type Actor } from '../shared/actor';
import {
  ForbiddenError,
  NotFoundError,
  PreconditionFailedError,
  UnauthenticatedError,
} from '../shared/errors';
import { auditActor, auditMeta, type RequestMeta } from '../shared/request-meta';

export const API_TOKEN_TTL_MS = 90 * 24 * 3600 * 1000;
export const API_TOKEN_MAX = 10;
/** Recognisable in leaks and secret scanners. */
const TOKEN_PREFIX = 'raydr_';

/** Personal access tokens for the MCP server (#146). Only the hash is stored; the token is shown once. */
export function createApiTokenService({
  uow,
  clock,
  tokens,
}: {
  uow: UnitOfWork;
  clock: Clock;
  tokens: Tokens;
}) {
  /** Tokens are managed from a signed-in browser only, so a leaked token can't mint more tokens. */
  const requireSession = (actor: Actor) => {
    if (actor.kind !== 'user') throw new UnauthenticatedError();
    if (actor.tokenScopes) throw new ForbiddenError('api_token.session_required');
    return actor;
  };

  return {
    async create(actor: Actor, input: { name: string; scopes: string[] }, meta?: RequestMeta) {
      const { userId } = requireSession(actor);
      const now = clock.now();
      const token = TOKEN_PREFIX + tokens.random();
      const scopes = [...new Set(input.scopes)];
      const row = await uow.run(async (r) => {
        if ((await r.apiTokens.countForUser(userId, now)) >= API_TOKEN_MAX)
          throw new PreconditionFailedError('api_token.limit');
        const created = await r.apiTokens.create({
          userId,
          name: input.name,
          tokenHash: tokens.hash(token),
          prefix: token.slice(0, TOKEN_PREFIX.length + 4),
          scopes,
          expiresAt: new Date(now.getTime() + API_TOKEN_TTL_MS),
        });
        await r.audit.record({
          ...auditActor(actor),
          ...auditMeta(meta),
          action: 'api_token.create',
          targetType: 'user',
          targetId: userId,
          summary: { tokenId: created.id, scopes },
        });
        return created;
      });
      return { ...row, token };
    },

    list: (actor: Actor) => uow.read.apiTokens.listForUser(requireSession(actor).userId),

    async revoke(actor: Actor, id: string, meta?: RequestMeta) {
      const { userId } = requireSession(actor);
      if (!(await uow.read.apiTokens.deleteForUser(userId, id)))
        throw new NotFoundError('api_token.not_found');
      await uow.read.audit.record({
        ...auditActor(actor),
        ...auditMeta(meta),
        action: 'api_token.revoke',
        targetType: 'user',
        targetId: userId,
        summary: { tokenId: id },
      });
    },

    /** Bearer token → Actor. Expired or revoked tokens, and suspended or deleted users, resolve to anonymous. */
    async actorForToken(token: string | undefined): Promise<Actor> {
      if (!token?.startsWith(TOKEN_PREFIX)) return ANONYMOUS;
      const now = clock.now();
      const t = await uow.read.apiTokens.findActive(tokens.hash(token), now);
      if (!t || t.user.status === 'SUSPENDED' || t.user.status === 'DELETED') return ANONYMOUS;
      await uow.read.apiTokens.touch(t.id, t.lastUsedAt, now);
      // No staff roles and no step-up: a token can never reach admin actions.
      return { kind: 'user', userId: t.user.id, platformRoles: [], tokenScopes: t.scopes };
    },
  };
}
export type ApiTokenService = ReturnType<typeof createApiTokenService>;
