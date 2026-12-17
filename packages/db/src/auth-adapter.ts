import { PrismaAdapter } from '@auth/prisma-adapter';
import type { Adapter } from '@auth/core/adapters';
import type { PrismaClient } from './client';

/** Auth.js storage (users, accounts, database sessions, verification tokens). Lives here because it touches Prisma. */
export function createAuthAdapter(prisma: PrismaClient): Adapter {
  const adapter = PrismaAdapter(prisma as never);
  return {
    ...adapter,
    createUser: async (data) => {
      const user = await prisma.user.create({ data: { ...data, workspaceTourPending: true } });
      return {
        id: user.id,
        name: user.name,
        email: user.email ?? data.email,
        emailVerified: user.emailVerified,
        image: user.image,
      };
    },
  };
}
