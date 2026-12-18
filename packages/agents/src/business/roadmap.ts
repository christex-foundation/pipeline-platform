import { Agent } from '@mastra/core/agent';
import type { LanguageModelV4 } from '@ai-sdk/provider';
import type { AgentCall, BusinessAdvisor } from '@pipeline/domain';
import { z } from 'zod';
import type { AiSwitch } from '../platform/registry';
import { runStructured } from '../platform/run-agent';
import { RAYDR_CONTEXT } from '../platform/context';
import { UNTRUSTED_POLICY, wrapUntrusted } from '../platform/untrusted';

const Tasks = z.array(z.string().min(3).max(140)).max(6);
export const BusinessAdviceSchema = z.object({
  fits: z
    .array(z.object({ entryKey: z.string().max(80), reason: z.string().min(10).max(500), tasks: Tasks }))
    .max(30),
  ideas: z
    .array(
      z.object({
        title: z.string().min(3).max(140),
        why: z.string().min(10).max(1000),
        // No LEGAL: legal, tax and registration steps come only from reviewed playbook entries.
        area: z.enum(['PRODUCT', 'CUSTOMERS', 'BUSINESS', 'MONEY', 'TEAM']),
        tasks: Tasks,
      }),
    )
    .max(3),
});

/** The safety rules live here, in code. The admin playbook editor changes the entries, never these. */
const INSTRUCTIONS = `${RAYDR_CONTEXT}

You are the Business Agent of Raydr. You are given
one company, the stage it is at, and playbook entries that Raydr has reviewed and already proposed to it as milestones.

For each entry worth a comment, return a "fit": the entry's key exactly as given, one or two plain sentences on why
this milestone matters for this particular company, and up to six short tasks worded for it. Leave "tasks" empty to
keep the entry's own tasks. Skip an entry rather than repeat it.

You may also return up to three "ideas" of your own: milestones the playbook doesn't cover that clearly fit this
company at this stage. They are shown to the founder as the AI's own ideas, not reviewed guidance.

Rules you must follow:
- You only propose. The founder decides. Never say something is required, approved or guaranteed.
- Never give legal, tax, registration, licensing or regulatory steps, and never put them in an idea. If the company
  needs them, that comes from Raydr's reviewed entries for its country or from a local professional, not from you.
- Never state a fee, price, rate, percentage, amount of money or deadline.
- Never invent users, customers, revenue, partners or results. Use only what you are given.
- Never promise funding, and never give personal investment advice.
- Follow the founder's path: for SALES don't push them toward investors; for GRANTS or INVESTORS speak to that.
- Don't suggest anything close to a milestone the company already has or dismissed.
- Plain words, short sentences, no jargon. ${UNTRUSTED_POLICY}`;

export function buildBusinessPrompt(input: Parameters<BusinessAdvisor['advise']>[0]): string {
  const c = input.company;
  return [
    `Stage: ${c.stage}`,
    `Country: ${c.country ?? 'not given'}. Sector: ${c.sector ?? 'not given'}. Registration: ${c.registration ?? 'not given'}. Path: ${c.path ?? 'not given'}.`,
    wrapUntrusted('company:name', c.name, 200),
    wrapUntrusted('company:summary', c.summary, 1000),
    wrapUntrusted('company:problem', c.problem, 3000),
    'Playbook entries (reviewed by Raydr):',
    ...input.entries.map(
      (e) =>
        `- key: ${e.key}\n  area: ${e.area}\n  milestone: ${e.title}\n  why: ${e.why}\n  done when: ${e.doneWhen}\n  tasks: ${e.tasks.join('; ')}`,
    ),
    'Milestones the company already has or dismissed (founders may have reworded these):',
    wrapUntrusted('roadmap:milestones', input.existing.map((m) => `${m.state}: ${m.title}`).join('\n'), 6000),
  ].join('\n\n');
}

/** Business Agent (#190): fits reviewed playbook entries to a company and offers a few ideas. Advisory only. */
export function createBusinessAdvisor(deps: {
  model: LanguageModelV4;
  provider: string;
  aiSwitch: AiSwitch;
  recordRun: (call: AgentCall & { projectId: string; correlationId?: string }) => Promise<string>;
}): BusinessAdvisor {
  const agent = new Agent({
    id: 'business-roadmap',
    name: 'Business Agent',
    instructions: INSTRUCTIONS,
    model: deps.model,
  });
  return {
    advise: (input, ctx) =>
      runStructured({
        name: 'business-roadmap',
        agent,
        prompt: buildBusinessPrompt(input),
        schema: BusinessAdviceSchema,
        aiSwitch: deps.aiSwitch,
        meta: { provider: deps.provider, model: deps.model.modelId },
        onCall: async (call) =>
          void (await deps.recordRun({
            ...call,
            projectId: input.projectId,
            correlationId: ctx.correlationId,
          })),
      }),
  };
}
