import type { DbClient } from '../client';
import type {
  MilestoneArea,
  MilestoneCompletion,
  MilestoneSource,
  Prisma,
  RoadmapMilestoneState,
  RoadmapStage,
  RoadmapStatus,
} from '../generated/prisma/client';

export type NewRoadmap = { projectId: string; stage: RoadmapStage; title: string; goal?: string };
export type RoadmapEditable = Partial<Pick<NewRoadmap, 'title' | 'goal'>>;
export type NewRoadmapMilestone = {
  roadmapId: string;
  title: string;
  why?: string;
  area: MilestoneArea;
  dueDate?: Date | null;
  source?: MilestoneSource;
  state?: RoadmapMilestoneState;
  completion?: MilestoneCompletion;
  evidenceUrl?: string | null;
  evidenceNote?: string | null;
  metricLabel?: string | null;
  metricTarget?: number | null;
  metricCurrent?: number | null;
  isPrivate?: boolean;
  /** The playbook entry (one version of it) a suggestion came from. */
  playbookEntryId?: string;
  suggestedTasks?: string[];
  suggestionReason?: string | null;
};
export type RoadmapMilestoneEditable = Partial<
  Omit<
    NewRoadmapMilestone,
    'roadmapId' | 'source' | 'state' | 'playbookEntryId' | 'suggestedTasks' | 'suggestionReason'
  >
>;

const milestones = {
  orderBy: { position: 'asc' },
  // Merged duplicates are closed copies of another task: they never count toward a milestone.
  include: {
    tasks: { where: { duplicateOfId: null }, select: { id: true, title: true, state: true } },
    playbookEntry: {
      select: {
        key: true,
        version: true,
        doneWhen: true,
        evidenceNeeded: true,
        sourceUrl: true,
        suggestedTasks: true,
      },
    },
  },
} satisfies Prisma.Roadmap$milestonesArgs;

export function createRoadmapRepository(db: DbClient) {
  const next = (max: number | null) => (max ?? -1) + 1;
  return {
    list: (projectId: string) =>
      db.roadmap.findMany({ where: { projectId }, orderBy: { position: 'asc' }, include: { milestones } }),
    find: (id: string) => db.roadmap.findUnique({ where: { id }, include: { milestones } }),
    current: (projectId: string) =>
      db.roadmap.findFirst({ where: { projectId, status: 'CURRENT' }, include: { milestones } }),
    /** Appends after the project's last roadmap. Call under the project lock. */
    async create(r: NewRoadmap & { status: RoadmapStatus; startedAt?: Date }) {
      const max = await db.roadmap.aggregate({ where: { projectId: r.projectId }, _max: { position: true } });
      return db.roadmap.create({ data: { ...r, position: next(max._max.position) }, select: { id: true } });
    },
    /** Optimistic: applies only to the revision the caller read. */
    update: async (id: string, revision: number, data: RoadmapEditable) =>
      (
        await db.roadmap.updateMany({
          where: { id, revision },
          data: { ...data, revision: { increment: 1 } },
        })
      ).count === 1,
    setStatus: (
      id: string,
      status: RoadmapStatus,
      extra: { startedAt?: Date; completedAt?: Date | null } = {},
    ) =>
      db.roadmap.update({
        where: { id },
        data: { status, ...extra, revision: { increment: 1 } },
        select: { id: true },
      }),

    findMilestone: (id: string) =>
      db.roadmapMilestone.findUnique({
        where: { id },
        include: { roadmap: { select: { projectId: true } }, ...milestones.include },
      }),
    /** Keys of the playbook entries this project has already been shown, whatever it did with them. */
    usedPlaybookKeys: async (projectId: string) =>
      (
        await db.roadmapMilestone.findMany({
          where: { roadmap: { projectId }, playbookEntryId: { not: null } },
          select: { playbookEntry: { select: { key: true } } },
        })
      ).map((m) => m.playbookEntry!.key),
    /** Appends after the roadmap's last milestone. */
    async addMilestone(m: NewRoadmapMilestone) {
      const max = await db.roadmapMilestone.aggregate({
        where: { roadmapId: m.roadmapId },
        _max: { position: true },
      });
      return db.roadmapMilestone.create({
        data: { ...m, position: next(max._max.position) },
        select: { id: true },
      });
    },
    /** Every milestone of the project, on any roadmap and in any state. */
    projectMilestones: (projectId: string) =>
      db.roadmapMilestone.findMany({
        where: { roadmap: { projectId } },
        select: { title: true, state: true, source: true },
      }),
    /** Adds the agent's note and tasks to a suggestion the founder hasn't decided on or edited; false otherwise. */
    annotateSuggestion: async (id: string, data: { suggestionReason: string; suggestedTasks?: string[] }) =>
      (await db.roadmapMilestone.updateMany({ where: { id, state: 'PROPOSED', revision: 0 }, data }))
        .count === 1,
    updateMilestone: async (id: string, revision: number, data: RoadmapMilestoneEditable) =>
      (
        await db.roadmapMilestone.updateMany({
          where: { id, revision },
          data: { ...data, revision: { increment: 1 } },
        })
      ).count === 1,
    setMilestoneState: async (
      id: string,
      from: RoadmapMilestoneState,
      to: RoadmapMilestoneState,
      extra: { completedAt?: Date | null; completedById?: string | null; dismissReason?: string | null } = {},
    ) =>
      (
        await db.roadmapMilestone.updateMany({
          where: { id, state: from },
          data: { state: to, ...extra, revision: { increment: 1 } },
        })
      ).count === 1,
    /** Move milestones to the end of another roadmap, keeping their order. */
    async moveMilestones(ids: string[], roadmapId: string) {
      const max = await db.roadmapMilestone.aggregate({ where: { roadmapId }, _max: { position: true } });
      let position = next(max._max.position);
      for (const id of ids)
        await db.roadmapMilestone.update({ where: { id }, data: { roadmapId, position: position++ } });
    },
  };
}
