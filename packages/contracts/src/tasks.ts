import { z } from 'zod';

export const TaskStateEnum = z.enum([
  'PROPOSED',
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'IN_REVIEW',
  'ACCEPTED',
  'CHANGES_REQUESTED',
  'CLOSED',
  'DEFERRED',
]);
export const TaskPriorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH']);
const RuleId = z.string().regex(/^I(\d|9[abc])\.[a-z0-9_]+$/);
const Tag = z.string().trim().toLowerCase().min(1).max(40);

export const TaskListQuery = z.object({
  state: TaskStateEnum.optional(),
  indicator: z
    .string()
    .regex(/^(\d|9[abc])$/)
    .optional(),
  priority: TaskPriorityEnum.optional(),
  skill: Tag.optional(),
});
const TaskFields = {
  title: z.string().trim().min(3).max(140),
  description: z.string().max(4000).optional(),
  priority: TaskPriorityEnum.optional(),
  labels: z.array(Tag).max(10).optional(),
  skills: z.array(Tag).max(8).optional(),
  complexity: z.number().int().min(1).max(5).nullable().optional(),
  ruleIds: z.array(RuleId).max(10).optional(),
  /** The roadmap milestone this task works toward; null takes it out of its milestone. */
  roadmapMilestoneId: z.uuid().nullable().optional(),
  /** Team only. Left out, a new task is as private as its milestone. */
  isPrivate: z.boolean().optional(),
};
export const TaskCreateBody = z.object(TaskFields);
export const TaskUpdateBody = z.object({
  ...TaskFields,
  title: TaskFields.title.optional(),
  revision: z.number().int().min(0),
  /** Required to make a private task public: the person has seen what becomes visible. */
  confirmPublic: z.literal(true).optional(),
});
export const TaskTransitionBody = z.object({
  to: TaskStateEnum,
  note: z.string().trim().max(2000).optional(),
});
export const IssuePublishingBody = z.object({ enabled: z.boolean() });
export const TaskMergeBody = z.object({ intoTaskId: z.uuid() });

export const AssistantAskBody = z.object({ text: z.string().trim().min(3).max(2000) });
export const AssistantProposeBody = z.object({ index: z.number().int().min(0).max(4) });
