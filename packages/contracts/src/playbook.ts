import { z } from 'zod';
import { COMPANY_PATHS, COMPANY_SECTORS, COUNTRY_CODES } from './company-profile';
import {
  MilestoneAreaEnum,
  MilestoneCompletionEnum,
  MilestoneRepeatEnum,
  RoadmapStageEnum,
} from './roadmaps';

/** A playbook entry as an admin writes it (#189). Empty countries, sectors or paths mean "any". */
export const PlaybookEntryBody = z.object({
  stage: RoadmapStageEnum,
  area: MilestoneAreaEnum,
  countries: z.array(z.enum(COUNTRY_CODES)).max(60),
  sectors: z.array(z.enum(COMPANY_SECTORS)).max(20),
  paths: z.array(z.enum(COMPANY_PATHS)).max(5),
  title: z.string().trim().min(3).max(140),
  why: z.string().trim().min(1).max(2000),
  doneWhen: z.string().trim().min(1).max(1000),
  evidenceNeeded: z.string().trim().max(1000),
  /** Each becomes a task title when a founder accepts the suggestion. */
  suggestedTasks: z.array(z.string().trim().min(3).max(140)).max(10),
  completion: MilestoneCompletionEnum,
  metricLabel: z.string().trim().min(1).max(80).nullable(),
  metricTarget: z.number().int().min(1).max(1_000_000_000).nullable(),
  /** Recurring duties: how often, the day of the month it falls due and, for quarterly or yearly, the month. */
  repeatEvery: MilestoneRepeatEnum.nullable().default(null),
  dueDay: z.number().int().min(1).max(28).nullable().default(null),
  dueMonth: z.number().int().min(1).max(12).nullable().default(null),
  sourceUrl: z
    .url({ protocol: /^https?$/ })
    .max(500)
    .nullable(),
  reviewedBy: z.string().trim().min(1).max(120).nullable(),
  reviewedAt: z.coerce.date().nullable(),
  recheckAt: z.coerce.date().nullable(),
});
export const PlaybookEntryCreateBody = PlaybookEntryBody.extend({
  /** Stable name across versions, e.g. "idea.talk-to-customers". */
  key: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/),
});
export const PlaybookActionBody = z.object({ action: z.enum(['publish', 'retire', 'revise']) });
