import type { CompanyProfileFields, Repositories, UnitOfWork } from '@pipeline/db';
import { authorize } from '../authz/guard';
import type { Clock } from '../ports/clock';
import { loadProjectForAuthz } from '../projects/project.service';
import type { Actor } from '../shared/actor';
import { UnauthenticatedError } from '../shared/errors';
import { auditActor, auditMeta, type RequestMeta } from '../shared/request-meta';

type Stage = NonNullable<CompanyProfileFields['stage']>;

/** Where an older "maturity" answer sits on the new stages, so founders aren't asked twice. */
const STAGE_OF_MATURITY: Record<string, Stage> = {
  IDEA: 'IDEA',
  PROTOTYPE: 'MVP',
  PILOT: 'FIRST_CUSTOMERS',
  PRODUCTION: 'PRODUCT_FIT',
  SCALING: 'GROWTH',
};

/**
 * The company's stage and where it came from: the current roadmap wins, then the founder's own answer,
 * then the maturity given at sign-up.
 */
export function companyStage(x: {
  roadmapStage?: Stage | null;
  profileStage?: Stage | null;
  maturity?: string | null;
}): { stage: Stage; source: 'roadmap' | 'profile' | 'maturity' } | null {
  if (x.roadmapStage) return { stage: x.roadmapStage, source: 'roadmap' };
  if (x.profileStage) return { stage: x.profileStage, source: 'profile' };
  const mapped = x.maturity ? STAGE_OF_MATURITY[x.maturity] : undefined;
  return mapped ? { stage: mapped, source: 'maturity' } : null;
}

/**
 * Company profile (#186): stage, country, sector, registration and path, so the roadmap and the playbook
 * know who they are for. The project team reads it; owners and maintainers change it. Never public.
 */
export function createCompanyProfileService({ uow, clock }: { uow: UnitOfWork; clock: Clock }) {
  async function guard(
    r: Pick<Repositories, 'projects' | 'accessGrants'>,
    actor: Actor,
    projectId: string,
    capability: 'project.viewPrivate' | 'task.manage',
  ) {
    const { ctx, project } = await loadProjectForAuthz(r, actor, projectId, clock.now());
    authorize(actor, capability, ctx, { hideAs: 'not_found', notFoundCode: 'project.not_found' });
    return project;
  }
  async function view(r: Repositories, projectId: string, maturity: string | null) {
    const profile = await r.companyProfiles.find(projectId);
    const roadmap = await r.roadmaps.current(projectId);
    return {
      /** null until the founder has answered once. */
      profile,
      stage: companyStage({ roadmapStage: roadmap?.stage, profileStage: profile?.stage, maturity }),
    };
  }

  return {
    async get(actor: Actor, projectId: string) {
      const project = await guard(uow.read, actor, projectId, 'project.viewPrivate');
      return view(uow.read, projectId, project.maturity);
    },

    /** Saving, even with nothing filled in, counts as having been asked. */
    async save(actor: Actor, projectId: string, input: CompanyProfileFields, meta?: RequestMeta) {
      if (actor.kind !== 'user') throw new UnauthenticatedError();
      return uow.run(async (r) => {
        const project = await guard(r, actor, projectId, 'task.manage');
        await r.companyProfiles.save(projectId, input);
        await r.audit.record({
          ...auditActor(actor),
          ...auditMeta(meta),
          action: 'company_profile.save',
          targetType: 'project',
          targetId: projectId,
          summary: { fields: Object.keys(input) },
        });
        return view(r, projectId, project.maturity);
      });
    },
  };
}
