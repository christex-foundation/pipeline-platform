import type { UnitOfWork } from '@pipeline/db';
import { companyStage } from '../company/company-profile.service';
import type { Clock } from '../ports/clock';
import type { BusinessAdvisor } from '../ports/business-advisor';
import { ROADMAP_SUGGESTIONS_REQUESTED, suggestFromPlaybook } from '../roadmaps/roadmap.service';
import { normalizeTitle } from '../tasks/engineering.service';

const STAGE_TITLE: Record<string, string> = {
  IDEA: 'Idea',
  MVP: 'Building the first version',
  FIRST_CUSTOMERS: 'First customers',
  PRODUCT_FIT: 'Product fit',
  GROWTH: 'Growth',
  NEW_COUNTRY: 'Entering a new country',
  MATURITY: 'Mature business',
};
const MAX_AGENT_IDEAS = 3;
/** Across a roadmap's life, so asking again and again can't fill it with AI ideas. */
const MAX_AGENT_IDEAS_PER_ROADMAP = 6;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/**
 * Fees, rates and deadlines may only come from a reviewed playbook entry, never from the model. Text that
 * states a percentage, a money amount or a time limit is not shown.
 */
export const statesFiguresOrDeadlines = (text: string) =>
  /\d\s*%|\bper ?cent\b|[$£€₦]\s*\d|\b\d[\d,.]*\s*(usd|sle|sll|leones?|dollars?|euros?|pounds?|cedis?|naira)\b|\b(usd|sle|sll|le)\s*\d|\bwithin \d+ (days?|weeks?|months?|years?)\b|\b(deadline|due by|no later than)\b/i.test(
    text,
  );
/** Legal, tax and registration steps come only from published entries for the country, never from the model. */
export const touchesLegalOrTax = (text: string) =>
  /\b(regist\w*|incorporat\w*|tax\w*|vat|gst|paye|nassit|licen[cs]\w*|permit\w*|legal\w*|lawyer\w*|attorney\w*|statut\w*|regulat\w*|complian\w*|visa\w*|trademark\w*|patent\w*)\b/i.test(
    text,
  );
/** The agent never promises money or gives personal investment advice. */
export const promisesFunding = (text: string) =>
  /\b(guarantee\w*|will (get|receive|secure|be) fund\w*|you should invest|invest your (own|personal|savings))\b/i.test(
    text,
  );
const safe = (...texts: string[]) => !texts.some((t) => statesFiguresOrDeadlines(t) || promisesFunding(t));

/**
 * Business Agent workflow (#190). The matching playbook entries are proposed by code, so a founder gets them
 * even with AI off. The agent then adds, to suggestions the founder hasn't touched, why each fits this company
 * and tasks worded for it, plus a few ideas of its own. Everything it writes is checked here before it is stored.
 */
export function createBusinessService({
  uow,
  clock,
  advisor,
}: {
  uow: UnitOfWork;
  clock: Clock;
  advisor?: BusinessAdvisor;
}) {
  return {
    /**
     * On approval: a project with no roadmap gets one for its stage, with the playbook's suggestions, and the
     * agent is asked to look at it. Safe to repeat.
     */
    async startForProject(projectId: string) {
      return uow.run(async (r) => {
        await r.projects.lock(projectId);
        const project = await r.projects.findById(projectId);
        if (!project || (await r.roadmaps.list(projectId)).length) return { started: false };
        const profile = await r.companyProfiles.find(projectId);
        const stage =
          companyStage({ roadmapStage: null, profileStage: profile?.stage, maturity: project.maturity })
            ?.stage ?? 'IDEA';
        const roadmap = await r.roadmaps.create({
          projectId,
          stage,
          title: STAGE_TITLE[stage]!,
          status: 'CURRENT',
          startedAt: clock.now(),
        });
        await suggestFromPlaybook(r, { id: roadmap.id, projectId, stage }, clock.now());
        await r.outbox.addOnce({
          type: ROADMAP_SUGGESTIONS_REQUESTED,
          aggregateId: roadmap.id,
          dedupeKey: `${ROADMAP_SUGGESTIONS_REQUESTED}:${roadmap.id}:start`,
        });
        return { started: true, stage };
      });
    },

    /** Worker: ask the agent about one roadmap and store what passes the checks. AI off or failing changes nothing. */
    async advise(roadmapId: string, ctx: { correlationId?: string } = {}) {
      const none = { annotated: 0, ideas: 0 };
      if (!advisor) return none;
      const roadmap = await uow.read.roadmaps.find(roadmapId);
      if (!roadmap) return none;
      const [project, profile, all] = [
        await uow.read.projects.findById(roadmap.projectId),
        await uow.read.companyProfiles.find(roadmap.projectId),
        await uow.read.roadmaps.projectMilestones(roadmap.projectId),
      ];
      if (!project) return none;
      // Only suggestions the founder hasn't decided on or edited. Legal and tax entries are never reworded.
      const open = roadmap.milestones.filter(
        (m) => m.state === 'PROPOSED' && m.revision === 0 && m.playbookEntry && m.area !== 'LEGAL',
      );
      const advice = await advisor
        .advise(
          {
            projectId: project.id,
            company: {
              name: project.name,
              summary: project.summary ?? '',
              problem: project.problem ?? '',
              stage: roadmap.stage,
              country: profile?.country ?? null,
              sector: profile?.sector ?? null,
              registration: profile?.registration ?? null,
              path: profile?.path ?? null,
            },
            entries: open.map((m) => ({
              key: m.playbookEntry!.key,
              title: m.title,
              why: m.why,
              doneWhen: m.playbookEntry!.doneWhen,
              area: m.area,
              tasks: m.playbookEntry!.suggestedTasks,
            })),
            existing: all.map((m) => ({ title: m.title, state: m.state })),
          },
          ctx,
        )
        .catch(() => null);
      if (!advice) return none;

      return uow.run(async (r) => {
        let annotated = 0;
        for (const fit of advice.fits) {
          const m = open.find((x) => x.playbookEntry!.key === fit.entryKey);
          const tasks = fit.tasks.map((t) => clip(t.trim(), 140)).filter((t) => t.length >= 3);
          if (!m || !safe(fit.reason, ...tasks) || touchesLegalOrTax([fit.reason, ...tasks].join(' ')))
            continue;
          const stored = await r.roadmaps.annotateSuggestion(m.id, {
            suggestionReason: clip(fit.reason.trim(), 500),
            // Keep the playbook's tasks unless the agent offered its own.
            ...(tasks.length ? { suggestedTasks: tasks.slice(0, 6) } : {}),
          });
          if (stored) annotated++;
        }

        const taken = new Set(all.map((m) => normalizeTitle(m.title)));
        const room =
          MAX_AGENT_IDEAS_PER_ROADMAP - roadmap.milestones.filter((m) => m.source === 'AGENT').length;
        let ideas = 0;
        for (const idea of advice.ideas.slice(0, MAX_AGENT_IDEAS)) {
          if (ideas >= room) break;
          const tasks = idea.tasks.map((t) => clip(t.trim(), 140)).filter((t) => t.length >= 3);
          const text = [idea.title, idea.why, ...tasks];
          const area = ['PRODUCT', 'CUSTOMERS', 'BUSINESS', 'MONEY', 'TEAM'].find((a) => a === idea.area);
          const title = clip(idea.title.trim(), 140);
          if (!area || title.length < 3 || taken.has(normalizeTitle(title))) continue;
          if (!safe(...text) || touchesLegalOrTax(text.join(' '))) continue;
          taken.add(normalizeTitle(title));
          await r.roadmaps.addMilestone({
            roadmapId,
            title,
            why: clip(idea.why.trim(), 2000),
            area: area as 'PRODUCT',
            isPrivate: area !== 'PRODUCT',
            source: 'AGENT',
            state: 'PROPOSED',
            suggestedTasks: tasks.slice(0, 6),
          });
          ideas++;
        }
        return { annotated, ideas };
      });
    },
  };
}
export type BusinessService = ReturnType<typeof createBusinessService>;
