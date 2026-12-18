import type { PlaybookFields, UnitOfWork } from '@pipeline/db';
import { authorize } from '../authz/guard';
import type { Clock } from '../ports/clock';
import type { Actor } from '../shared/actor';
import { ConflictError, NotFoundError, PreconditionFailedError, ValidationError } from '../shared/errors';
import { auditActor, auditMeta, type RequestMeta } from '../shared/request-meta';

type Reviewable = {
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
export function playbookPublishGaps(e: Reviewable, today: Date): string[] {
  const gaps: string[] = [];
  if (e.completion === 'METRIC' && !(e.metricLabel && e.metricTarget)) gaps.push('metric');
  if (e.area !== 'LEGAL') return gaps;
  if (!e.reviewedBy?.trim()) gaps.push('reviewedBy');
  if (!e.reviewedAt) gaps.push('reviewedAt');
  if (!e.sourceUrl) gaps.push('sourceUrl');
  if (!e.recheckAt || e.recheckAt < today) gaps.push('recheckAt');
  return gaps;
}

/** The parts of a company an entry is matched on. */
export type PlaybookCompany = { countries: string[]; sector: string | null; path: string | null };
export const companyForPlaybook = (
  p: {
    country: string | null;
    expansionCountries: string[];
    sector: string | null;
    path: string | null;
  } | null,
): PlaybookCompany => ({
  countries: [p?.country, ...(p?.expansionCountries ?? [])].filter((c) => c != null),
  sector: p?.sector ?? null,
  path: p?.path ?? null,
});

/**
 * Whether an entry fits a company today. An empty list means "any"; a company that hasn't answered only gets
 * the general entries. A legal or tax entry whose check date has passed fits no one until it is checked again.
 */
export function playbookApplies(
  e: { area: string; countries: string[]; sectors: string[]; paths: string[]; recheckAt: Date | null },
  c: PlaybookCompany,
  today: Date,
): boolean {
  if (e.area === 'LEGAL' && (!e.recheckAt || e.recheckAt < today)) return false;
  return (
    (e.countries.length === 0 || e.countries.some((x) => c.countries.includes(x))) &&
    (e.sectors.length === 0 || (c.sector != null && e.sectors.includes(c.sector))) &&
    (e.paths.length === 0 || (c.path != null && e.paths.includes(c.path)))
  );
}

/** Made-up companies an admin tests a draft against before publishing (#189). */
export const PLAYBOOK_SAMPLES: (PlaybookCompany & { key: string })[] = [
  { key: 'unanswered', countries: [], sector: null, path: null },
  { key: 'freetownShop', countries: ['SL'], sector: 'COMMERCE', path: 'SALES' },
  { key: 'freetownClinic', countries: ['SL'], sector: 'HEALTH', path: 'GRANTS' },
  { key: 'accraFintech', countries: ['GH'], sector: 'FINANCE', path: 'INVESTORS' },
  { key: 'secondCountry', countries: ['SL', 'LR'], sector: 'LOGISTICS', path: 'SALES' },
];

const DUE_SOON_MS = 30 * 864e5;

/**
 * The business playbook (#188, #189): the reviewed content roadmap suggestions come from. Admins write,
 * publish and retire; each version is its own row, so a new one never rewrites a founder's roadmap.
 */
export function createPlaybookService({ uow, clock }: { uow: UnitOfWork; clock: Clock }) {
  const admin = (actor: Actor) => authorize(actor, 'admin.playbook.manage', { now: clock.now() });
  const record = (
    r: Parameters<Parameters<UnitOfWork['run']>[0]>[0],
    actor: Actor,
    action: string,
    entry: { id: string; key: string; version: number },
    meta?: RequestMeta,
  ) =>
    r.audit.record({
      ...auditActor(actor),
      ...auditMeta(meta),
      action: `playbook.${action}`,
      targetType: 'playbook_entry',
      targetId: entry.id,
      summary: { key: entry.key, version: entry.version },
    });
  type Outcome = Awaited<ReturnType<UnitOfWork['read']['playbook']['outcomes']>>[number];
  /** How founders responded, without saying who. "Edited" means accepted with the wording changed. */
  const tally = (rows: Outcome[]) => {
    const kept = rows.filter((m) => m.state === 'PLANNED' || m.state === 'DONE');
    return {
      waiting: rows.filter((m) => m.state === 'PROPOSED').length,
      accepted: kept.length,
      edited: kept.filter((m) => m.title !== m.playbookEntry!.title || m.why !== m.playbookEntry!.why).length,
      dismissed: rows.filter((m) => m.state === 'DISMISSED').length,
    };
  };

  return {
    /** One row per entry (its published version, else its newest), with feedback and what is due a check. */
    async overview(actor: Actor) {
      admin(actor);
      const [rows, outcomes] = [await uow.read.playbook.list(), await uow.read.playbook.outcomes()];
      const soon = new Date(clock.now().getTime() + DUE_SOON_MS);
      const keys = [...new Set(rows.map((e) => e.key))];
      const entries = keys.map((key) => {
        const versions = rows.filter((e) => e.key === key);
        const head = versions.find((e) => e.status === 'PUBLISHED') ?? versions[0]!;
        return {
          ...head,
          draftId: versions.find((e) => e.status === 'DRAFT' && e.id !== head.id)?.id ?? null,
          feedback: tally(outcomes.filter((m) => m.playbookEntry!.key === key)),
        };
      });
      return {
        entries,
        // Published entries whose check date has passed or falls within a month; legal and tax ones first.
        due: entries
          .filter((e) => e.status === 'PUBLISHED' && e.recheckAt && e.recheckAt < soon)
          .sort((a, b) => a.recheckAt!.getTime() - b.recheckAt!.getTime())
          .map((e) => ({
            id: e.id,
            title: e.title,
            area: e.area,
            recheckAt: e.recheckAt!,
            overdue: e.recheckAt! < clock.now(),
          })),
      };
    },

    /** One version with its history, what it still needs, its feedback, and a test against sample companies. */
    async get(actor: Actor, id: string) {
      admin(actor);
      const entry = await uow.read.playbook.find(id);
      if (!entry) throw new NotFoundError('playbook.not_found');
      const now = clock.now();
      const [versions, outcomes, stage] = [
        await uow.read.playbook.list({ key: entry.key }),
        await uow.read.playbook.outcomes(entry.key),
        await uow.read.playbook.list({ status: 'PUBLISHED', stage: entry.stage }),
      ];
      const published = stage.find((e) => e.key === entry.key);
      const others = stage.filter((e) => e.key !== entry.key);
      return {
        entry,
        versions: versions.map(({ id, version, status, publishedAt, retiredAt }) => ({
          id,
          version,
          status,
          publishedAt,
          retiredAt,
        })),
        gaps: playbookPublishGaps(entry, now),
        feedback: tally(outcomes),
        // Founders' own words, with nothing that says which company wrote them.
        reasons: outcomes.flatMap((m) => (m.dismissReason ? [m.dismissReason] : [])),
        /** For each sample company at this stage: is this version suggested, was the published one, and what else it gets. */
        samples: PLAYBOOK_SAMPLES.map((c) => ({
          key: c.key,
          suggested: playbookApplies(entry, c, now),
          publishedSuggested: !!published && playbookApplies(published, c, now),
          alongside: others.filter((e) => playbookApplies(e, c, now)).map((e) => e.title),
        })),
      };
    },

    async createDraft(actor: Actor, key: string, input: PlaybookFields, meta?: RequestMeta) {
      admin(actor);
      return uow.run(async (r) => {
        if ((await r.playbook.list({ key })).length) throw new ConflictError('playbook.key_taken');
        const { id } = await r.playbook.create(key, 1, input);
        await record(r, actor, 'create', { id, key, version: 1 }, meta);
        return { id };
      });
    },

    async updateDraft(actor: Actor, id: string, input: PlaybookFields, meta?: RequestMeta) {
      admin(actor);
      return uow.run(async (r) => {
        const entry = await r.playbook.find(id);
        if (!entry) throw new NotFoundError('playbook.not_found');
        if (!(await r.playbook.updateDraft(id, input)))
          throw new PreconditionFailedError('playbook.not_draft');
        await record(r, actor, 'update', entry, meta);
        return { id };
      });
    },

    /** Start the next version as a draft, copied from this one. One draft per entry at a time. */
    async revise(actor: Actor, id: string, meta?: RequestMeta) {
      admin(actor);
      return uow.run(async (r) => {
        const entry = await r.playbook.find(id);
        if (!entry) throw new NotFoundError('playbook.not_found');
        const versions = await r.playbook.list({ key: entry.key });
        if (versions.some((e) => e.status === 'DRAFT')) throw new ConflictError('playbook.draft_exists');
        const {
          id: _id,
          key,
          version: _version,
          status: _status,
          publishedAt: _p,
          retiredAt: _r,
          createdAt: _c,
          updatedAt: _u,
          ...fields
        } = entry;
        const version = versions[0]!.version + 1;
        const draft = await r.playbook.create(key, version, fields);
        await record(r, actor, 'revise', { id: draft.id, key, version }, meta);
        return { id: draft.id };
      });
    },

    /** Publish a draft. The version it replaces is retired in the same step. */
    async publish(actor: Actor, id: string, meta?: RequestMeta) {
      admin(actor);
      return uow.run(async (r) => {
        const entry = await r.playbook.find(id);
        if (!entry) throw new NotFoundError('playbook.not_found');
        if (entry.status !== 'DRAFT') throw new PreconditionFailedError('playbook.not_draft');
        const missing = playbookPublishGaps(entry, clock.now());
        if (missing.length) throw new ValidationError('playbook.incomplete', { missing });
        await r.playbook.publish(id, entry.key, clock.now());
        await record(r, actor, 'publish', entry, meta);
        return { id };
      });
    },

    /** Stop suggesting an entry. Milestones that came from it stay as they are. */
    async retire(actor: Actor, id: string, meta?: RequestMeta) {
      admin(actor);
      return uow.run(async (r) => {
        const entry = await r.playbook.find(id);
        if (!entry) throw new NotFoundError('playbook.not_found');
        if (entry.status !== 'PUBLISHED') throw new PreconditionFailedError('playbook.not_published');
        await r.playbook.retire(id, clock.now());
        await record(r, actor, 'retire', entry, meta);
        return { id };
      });
    },
  };
}
export type PlaybookService = ReturnType<typeof createPlaybookService>;
