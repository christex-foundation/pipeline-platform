import type { DbClient } from '../client';
import type {
  CompanyPath,
  CompanyRegistration,
  CompanySector,
  RoadmapStage,
} from '../generated/prisma/client';

export type CompanyProfileFields = {
  stage?: RoadmapStage | null;
  country?: string | null;
  expansionCountries?: string[];
  sector?: CompanySector | null;
  registration?: CompanyRegistration | null;
  path?: CompanyPath | null;
};

/** One row per project, private to its team (#186). */
export function createCompanyProfileRepository(db: DbClient) {
  return {
    find: (projectId: string) => db.companyProfile.findUnique({ where: { projectId } }),
    save: (projectId: string, data: CompanyProfileFields) =>
      db.companyProfile.upsert({ where: { projectId }, create: { projectId, ...data }, update: data }),
  };
}
