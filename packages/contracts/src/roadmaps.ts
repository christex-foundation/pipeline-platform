import { z } from 'zod';

export const ROADMAP_STAGES = [
  'IDEA',
  'MVP',
  'FIRST_CUSTOMERS',
  'PRODUCT_FIT',
  'GROWTH',
  'NEW_COUNTRY',
  'MATURITY',
] as const;
export const RoadmapStageEnum = z.enum(ROADMAP_STAGES);
export const MilestoneAreaEnum = z.enum(['PRODUCT', 'CUSTOMERS', 'BUSINESS', 'LEGAL', 'MONEY', 'TEAM']);
export const MilestoneCompletionEnum = z.enum(['TASKS', 'DOCUMENT', 'METRIC']);

const RoadmapFields = {
  title: z.string().trim().min(3).max(140),
  goal: z.string().trim().max(1000).optional(),
};
export const RoadmapCreateBody = z.object({ stage: RoadmapStageEnum, ...RoadmapFields });
export const RoadmapUpdateBody = z.object({
  ...RoadmapFields,
  title: RoadmapFields.title.optional(),
  revision: z.number().int().min(0),
});
/** Make a roadmap the current stage; `carryOver` brings the unfinished milestones of the stage being left. */
export const RoadmapActivateBody = z.object({ carryOver: z.boolean().optional() });

export const MILESTONE_REPEATS = ['MONTHLY', 'QUARTERLY', 'YEARLY'] as const;
export const MilestoneRepeatEnum = z.enum(MILESTONE_REPEATS);

const MilestoneFields = {
  title: z.string().trim().min(3).max(140),
  why: z.string().trim().max(2000).optional(),
  area: MilestoneAreaEnum,
  dueDate: z.coerce.date().nullable().optional(),
  /** Marking it done adds the next one, a month, a quarter or a year later. */
  repeatEvery: MilestoneRepeatEnum.nullable().optional(),
  completion: MilestoneCompletionEnum.optional(),
  evidenceUrl: z
    .url({ protocol: /^https?$/ })
    .max(500)
    .nullable()
    .optional(),
  evidenceNote: z.string().trim().max(2000).nullable().optional(),
  metricLabel: z.string().trim().min(1).max(80).nullable().optional(),
  metricTarget: z.number().int().min(1).max(1_000_000_000).nullable().optional(),
  metricCurrent: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
  /** Left out, everything but product work is private. */
  isPrivate: z.boolean().optional(),
};
export const RoadmapMilestoneCreateBody = z.object(MilestoneFields);
export const RoadmapMilestoneUpdateBody = z.object({
  ...MilestoneFields,
  title: MilestoneFields.title.optional(),
  area: MilestoneAreaEnum.optional(),
  revision: z.number().int().min(0),
});
export const RoadmapMilestoneTransitionBody = z.object({
  to: z.enum(['PLANNED', 'DONE', 'DISMISSED']),
  reason: z.string().trim().max(500).optional(),
});

/** Evidence for a finished milestone, sent with a request for Raydr to check it (#191). Links only, no uploads. */
export const MilestoneVerificationRequestBody = z.object({
  evidenceUrl: MilestoneFields.evidenceUrl,
  evidenceNote: MilestoneFields.evidenceNote,
});
export const MilestoneVerificationDecisionBody = z.object({
  decision: z.enum(['VERIFIED', 'CHANGES_REQUESTED']),
  reason: z.string().trim().max(1000).optional(),
});
