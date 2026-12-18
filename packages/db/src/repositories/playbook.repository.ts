import type { DbClient } from '../client';
import type { PlaybookStatus, Prisma, RoadmapStage } from '../generated/prisma/client';

export type PlaybookFilter = { status?: PlaybookStatus; stage?: RoadmapStage; key?: string };
export type PlaybookFields = Omit<
  Prisma.PlaybookEntryUncheckedCreateInput,
  'id' | 'key' | 'version' | 'status' | 'publishedAt' | 'retiredAt' | 'createdAt' | 'updatedAt' | 'milestones'
>;

/**
 * Playbook entries (#188), one row per version. The table is small: callers filter by country, sector and
 * path in code (domain `playbookApplies`), so no search engine is needed.
 */
export function createPlaybookRepository(db: DbClient) {
  return {
    find: (id: string) => db.playbookEntry.findUnique({ where: { id } }),
    /** In the order written within a stage (ids are time-ordered), newest version of a key first. */
    list: (f: PlaybookFilter = {}) =>
      db.playbookEntry.findMany({
        where: f,
        orderBy: [{ stage: 'asc' }, { key: 'asc' }, { version: 'desc' }],
      }),
    create: (key: string, version: number, data: PlaybookFields) =>
      db.playbookEntry.create({ data: { ...data, key, version }, select: { id: true } }),
    /** Only a draft can change: published and retired versions are what founders were shown. */
    updateDraft: async (id: string, data: PlaybookFields) =>
      (await db.playbookEntry.updateMany({ where: { id, status: 'DRAFT' }, data })).count === 1,
    /** Publishes this version and retires the one it replaces. */
    async publish(id: string, key: string, at: Date) {
      await db.playbookEntry.updateMany({
        where: { key, status: 'PUBLISHED', id: { not: id } },
        data: { status: 'RETIRED', retiredAt: at },
      });
      await db.playbookEntry.update({ where: { id }, data: { status: 'PUBLISHED', publishedAt: at } });
    },
    retire: (id: string, at: Date) =>
      db.playbookEntry.update({ where: { id }, data: { status: 'RETIRED', retiredAt: at } }),
    /**
     * What founders did with each suggestion. No project or person is selected: admins see outcomes and
     * reasons, never whose they are.
     */
    outcomes: (key?: string) =>
      db.roadmapMilestone.findMany({
        where: { playbookEntry: key ? { key } : { isNot: null } },
        select: {
          state: true,
          title: true,
          why: true,
          dismissReason: true,
          playbookEntry: { select: { key: true, title: true, why: true } },
        },
      }),
  };
}
