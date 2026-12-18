import type { DbClient } from '../client';
import type { CompanyPath, CompanySector, PlaybookStatus, RoadmapStage } from '../generated/prisma/client';

export type PlaybookFilter = {
  status?: PlaybookStatus;
  stage?: RoadmapStage;
  /** With these set, also keeps entries that apply to any country, sector or path. */
  countries?: string[];
  sector?: CompanySector | null;
  path?: CompanyPath | null;
};

/**
 * Playbook entries (#188). Found by stage, country, sector and path with plain filters: at this size no
 * search engine is needed.
 */
export function createPlaybookRepository(db: DbClient) {
  const applies = (f: PlaybookFilter) => [
    ...(f.countries
      ? [{ OR: [{ countries: { isEmpty: true } }, { countries: { hasSome: f.countries } }] }]
      : []),
    ...(f.sector !== undefined
      ? [{ OR: [{ sectors: { isEmpty: true } }, ...(f.sector ? [{ sectors: { has: f.sector } }] : [])] }]
      : []),
    ...(f.path !== undefined
      ? [{ OR: [{ paths: { isEmpty: true } }, ...(f.path ? [{ paths: { has: f.path } }] : [])] }]
      : []),
  ];
  return {
    find: (id: string) => db.playbookEntry.findUnique({ where: { id } }),
    list: (f: PlaybookFilter = {}) =>
      db.playbookEntry.findMany({
        where: { status: f.status, stage: f.stage, AND: applies(f) },
        orderBy: [{ stage: 'asc' }, { key: 'asc' }, { version: 'desc' }],
      }),
    /**
     * What may be suggested to a company today: published entries that fit it. A legal or tax entry whose
     * check date has passed is left out until someone checks it again.
     */
    suggestable: (
      f: Required<Pick<PlaybookFilter, 'stage' | 'countries' | 'sector' | 'path'>>,
      today: Date,
    ) =>
      db.playbookEntry.findMany({
        where: {
          status: 'PUBLISHED',
          stage: f.stage,
          AND: applies(f),
          NOT: { area: 'LEGAL', OR: [{ recheckAt: null }, { recheckAt: { lt: today } }] },
        },
        // Ids are time-ordered, so entries are suggested in the order they were written.
        orderBy: { id: 'asc' },
      }),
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
  };
}
