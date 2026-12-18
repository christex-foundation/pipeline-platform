import type { PlaybookFilter, UnitOfWork } from '@pipeline/db';
import { authorize } from '../authz/guard';
import type { Clock } from '../ports/clock';
import type { Actor } from '../shared/actor';
import { NotFoundError, PreconditionFailedError, ValidationError } from '../shared/errors';
import { auditActor, auditMeta, type RequestMeta } from '../shared/request-meta';

type Entry = {
  area: string;
  completion: string;
  metricLabel: string | null;
  metricTarget: number | null;
  sourceUrl: string | null;
  reviewedBy: string | null;
  reviewedAt: Date | null;
  recheckAt: Date | null;
};

/**
 * What an entry still needs before it can be published. Legal and tax entries (area LEGAL) need a named
 * reviewer, a source and a date to check them again; a number entry needs its label and target.
 */
export function playbookPublishGaps(e: Entry, today: Date): string[] {
  const gaps: string[] = [];
  if (e.completion === 'METRIC' && !(e.metricLabel && e.metricTarget)) gaps.push('metric');
  if (e.area !== 'LEGAL') return gaps;
  if (!e.reviewedBy?.trim()) gaps.push('reviewedBy');
  if (!e.reviewedAt) gaps.push('reviewedAt');
  if (!e.sourceUrl) gaps.push('sourceUrl');
  if (!e.recheckAt || e.recheckAt < today) gaps.push('recheckAt');
  return gaps;
}

/**
 * The business playbook (#188): the reviewed content roadmap suggestions come from. Admins publish and
 * retire; each version is its own row, so publishing a new one never rewrites a founder's roadmap.
 */
export function createPlaybookService({ uow, clock }: { uow: UnitOfWork; clock: Clock }) {
  const change = (action: 'publish' | 'retire') =>
    async function (actor: Actor, id: string, meta?: RequestMeta) {
      authorize(actor, 'admin.playbook.manage', { now: clock.now() });
      return uow.run(async (r) => {
        const entry = await r.playbook.find(id);
        if (!entry) throw new NotFoundError('playbook.not_found');
        if (action === 'publish') {
          if (entry.status !== 'DRAFT') throw new PreconditionFailedError('playbook.not_draft');
          const missing = playbookPublishGaps(entry, clock.now());
          if (missing.length) throw new ValidationError('playbook.incomplete', { missing });
          await r.playbook.publish(id, entry.key, clock.now());
        } else {
          if (entry.status !== 'PUBLISHED') throw new PreconditionFailedError('playbook.not_published');
          await r.playbook.retire(id, clock.now());
        }
        await r.audit.record({
          ...auditActor(actor),
          ...auditMeta(meta),
          action: `playbook.${action}`,
          targetType: 'playbook_entry',
          targetId: id,
          summary: { key: entry.key, version: entry.version },
        });
        return { status: action === 'publish' ? ('PUBLISHED' as const) : ('RETIRED' as const) };
      });
    };
  return {
    async list(actor: Actor, filter: PlaybookFilter = {}) {
      authorize(actor, 'admin.playbook.manage', { now: clock.now() });
      return uow.read.playbook.list(filter);
    },
    /** Publish a draft. The version it replaces is retired in the same step. */
    publish: change('publish'),
    /** Stop suggesting an entry. Milestones that came from it stay as they are. */
    retire: change('retire'),
  };
}
export type PlaybookService = ReturnType<typeof createPlaybookService>;
