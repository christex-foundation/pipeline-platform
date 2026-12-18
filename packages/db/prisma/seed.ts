import 'dotenv/config';
import { createPrismaClient } from '../src/client';
import { PLAYBOOK } from './playbook';
import { SDGS } from './sdgs';

const url = process.env.MIGRATE_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
const prisma = createPrismaClient(url);

for (const s of SDGS) {
  const data = { code: `SDG${s.id}`, title: s.title };
  await prisma.sdg.upsert({ where: { id: s.id }, create: { id: s.id, ...data }, update: data });
}
console.log(`seeded ${SDGS.length} SDGs`);

// General playbook entries, published as reviewed by the Raydr team. Only keys not yet present are added.
const today = new Date();
const known = new Set((await prisma.playbookEntry.findMany({ select: { key: true } })).map((e) => e.key));
const fresh = PLAYBOOK.filter((e) => !known.has(e.key));
await prisma.playbookEntry.createMany({
  data: fresh.map((e) => ({
    ...e,
    status: 'PUBLISHED' as const,
    publishedAt: today,
    reviewedBy: 'Raydr team',
    reviewedAt: today,
    recheckAt: new Date(Date.UTC(today.getUTCFullYear() + 1, today.getUTCMonth(), today.getUTCDate())),
  })),
});
console.log(`seeded ${fresh.length} playbook entries`);

// Admins: `pnpm db:seed:admin <email>` (see prisma/seed-admin.ts).

await prisma.$disconnect();
