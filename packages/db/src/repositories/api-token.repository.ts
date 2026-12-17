import type { DbClient } from '../client';
import { rolesOf, staffSelect } from './platform-admin';

const HOUR = 3600 * 1000;
const listed = {
  id: true,
  name: true,
  prefix: true,
  scopes: true,
  expiresAt: true,
  lastUsedAt: true,
  createdAt: true,
};

export function createApiTokenRepository(db: DbClient) {
  return {
    create: (data: {
      userId: string;
      name: string;
      tokenHash: string;
      prefix: string;
      scopes: string[];
      expiresAt: Date;
    }) => db.apiToken.create({ data, select: listed }),
    countForUser: (userId: string, now: Date) =>
      db.apiToken.count({ where: { userId, expiresAt: { gt: now } } }),
    listForUser: (userId: string) =>
      db.apiToken.findMany({ where: { userId }, select: listed, orderBy: { createdAt: 'desc' } }),
    /** The MCP server's token lookup: one query for token, user status and roles. */
    findActive: async (tokenHash: string, now: Date) => {
      const t = await db.apiToken.findFirst({
        where: { tokenHash, expiresAt: { gt: now } },
        select: {
          id: true,
          scopes: true,
          lastUsedAt: true,
          user: { select: { id: true, status: true, ...staffSelect } },
        },
      });
      if (!t) return null;
      const { platformAdmin: _a, ...user } = t.user;
      return { ...t, user: { ...user, platformRoles: rolesOf(t.user) } };
    },
    /** At most one write an hour per token, so busy agents don't write on every call. */
    touch: (id: string, lastUsedAt: Date | null, now: Date) =>
      !lastUsedAt || now.getTime() - lastUsedAt.getTime() > HOUR
        ? db.apiToken.update({ where: { id }, data: { lastUsedAt: now }, select: { id: true } })
        : null,
    deleteForUser: async (userId: string, id: string) =>
      (await db.apiToken.deleteMany({ where: { id, userId } })).count,
  };
}
export type ApiTokenRepository = ReturnType<typeof createApiTokenRepository>;
