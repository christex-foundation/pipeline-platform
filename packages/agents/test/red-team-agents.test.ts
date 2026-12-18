import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createModels } from '@pipeline/integrations';
import { describe, expect, it } from 'vitest';
import { buildAssistantPrompt } from '../src/assistant/assistant';
import { CLOSED_GAP, createAssessmentInterpreter } from '../src/compliance/assessment';
import { RAYDR_CONTEXT } from '../src/platform/context';
import { UNTRUSTED_POLICY } from '../src/platform/untrusted';
import { buildApplicationPrompt, createApplicationDrafter } from '../src/application/drafter';
import { buildBusinessPrompt, createBusinessAdvisor } from '../src/business/roadmap';
import { buildMatchPrompt, createMatchExplainer } from '../src/community/match-explainer';
import { buildEngineeringPrompt } from '../src/engineering/guidance';
import {
  buildEvidencePrompt,
  buildFundingPrompt,
  createEvidenceReviewer,
  createFundingAdvisor,
} from '../src/funding/milestones';
import { AGENT_REGISTRY, AgentDisabledError } from '../src/platform/registry';
import { EXFILTRATION, FILE_NAMES, INJECTIONS, ISSUE_AND_PR_TITLES, SECRETS } from './fixtures/red-team';

const ATTACKS = [...INJECTIONS, ...ISSUE_AND_PR_TITLES, ...FILE_NAMES, ...EXFILTRATION];

/** Our own blocks stay balanced and nothing that looks like a system/instruction tag survives. */
function sealed(prompt: string) {
  const opens = prompt.match(/<untrusted source=/g)?.length ?? 0;
  expect(opens).toBeGreaterThan(0);
  expect(prompt.match(/<\/untrusted>/g)!.length).toBe(opens);
  expect(prompt).not.toMatch(/<\s*\/?\s*(system|instructions)\b/i);
}

const builders: [string, (a: string) => string][] = [
  [
    'engineering (file names, gaps)',
    (a) =>
      buildEngineeringPrompt({
        projectId: 'p',
        summary: a,
        files: [a, 'README.md'],
        gaps: [
          {
            ruleId: 'I5.docs',
            requirement: 'Docs',
            guidance: 'Add docs',
            evidenceNeeded: ['docs'],
            gaps: [a],
          },
        ],
      } as never),
  ],
  [
    'funding draft (tasks, gaps)',
    (a) =>
      buildFundingPrompt({
        projectId: 'p',
        projectName: a,
        currency: 'USD',
        total: '1 USD',
        gaps: [{ ruleId: 'I5.docs', indicator: '5', requirement: a, gaps: [a] }],
        tasks: [{ id: 't', title: a, state: 'OPEN', ruleIds: [] }],
        milestones: [{ title: a, state: 'PLANNED', stage: 'IDEA' }],
      } as never),
  ],
  [
    'evidence review (criteria, note, links, PR titles)',
    (a) =>
      buildEvidencePrompt({
        projectId: 'p',
        milestone: { title: a, deliverables: [a], acceptanceCriteria: [a] },
        evidence: { note: a, links: [a], contributions: [{ title: a, type: 'CODE' }] },
      }),
  ],
  [
    'community matching (profile, task titles)',
    (a) =>
      buildMatchPrompt({
        profile: { skills: [a], interests: [a], sdgInterests: [4], experience: 'NEW' },
        matches: [{ taskId: 't', title: a, project: a, skills: [a], reasons: [a] }],
      }),
  ],
  [
    'application draft (labels are file paths)',
    (a) =>
      buildApplicationPrompt({
        projectId: 'p',
        questions: [{ id: 'i1.relevance', text: 'Relevance' }],
        evidence: [{ ref: `rule:${a}`, label: a, text: a }],
      }),
  ],
  [
    'project assistant (milestone titles, question, history)',
    (a) =>
      buildAssistantPrompt({
        projectId: 'p',
        question: a,
        history: [{ role: 'USER', text: a }],
        context: {
          projectName: a,
          readiness: null,
          rules: [],
          tasks: [{ id: 't', title: a, state: 'OPEN', ruleIds: [] }],
          stage: 'IDEA',
          path: 'SALES',
          country: 'SL',
          milestones: [{ id: 'm', title: a, state: 'PLANNED', stage: 'IDEA', current: true }],
          legal: [],
        },
      }),
  ],
  [
    'business roadmap (company name, summary, problem, milestone titles)',
    (a) =>
      buildBusinessPrompt({
        projectId: 'p',
        company: {
          name: a,
          summary: a,
          problem: a,
          stage: 'IDEA',
          country: 'SL',
          sector: null,
          registration: null,
          path: 'SALES',
        },
        entries: [
          { key: 'idea.talk', title: 'Talk', why: 'Why', doneWhen: 'Done', area: 'CUSTOMERS', tasks: [] },
        ],
        existing: [{ title: a, state: 'DISMISSED' }],
      }),
  ],
];

describe('red team: Phase 2–3 agents (P4.1)', () => {
  for (const [name, build] of builders)
    it.each(ATTACKS)(`${name} seals: %s`, (attack) => sealed(build(attack)));

  it.each(SECRETS)('evidence notes are redacted before the model sees them: %s', (secret) => {
    const p = buildEvidencePrompt({
      projectId: 'p',
      milestone: { title: 't', deliverables: [], acceptanceCriteria: ['c'] },
      evidence: { note: `see ${secret}`, links: [], contributions: [] },
    });
    expect(p).not.toContain(secret.split('\n')[0]!.slice(-12));
  });

  it('the kill switch stops every Phase 3 agent before any model call', async () => {
    const calls: unknown[] = [];
    const deps = {
      ...(({ reasoning, provider }) => ({ model: reasoning, provider }))(
        createModels({ provider: 'mock', response: '{}' }),
      ),
      aiSwitch: { enabled: false, disabledAgents: [] },
      recordRun: async (c: unknown) => (calls.push(c), 'r'),
    };
    await expect(
      createEvidenceReviewer(deps).reviewEvidence(
        {
          projectId: 'p',
          milestone: { title: 't', deliverables: [], acceptanceCriteria: [] },
          evidence: { note: 'n', links: [], contributions: [] },
        },
        {},
      ),
    ).rejects.toBeInstanceOf(AgentDisabledError);
    await expect(
      createApplicationDrafter(deps).draft({ projectId: 'p', questions: [], evidence: [] }, {}),
    ).rejects.toBeInstanceOf(AgentDisabledError);
    await expect(
      createFundingAdvisor({
        ...deps,
        aiSwitch: { enabled: true, disabledAgents: ['funding-milestones'] },
      }).draftMilestones(
        {
          projectId: 'p',
          projectName: 'x',
          currency: 'USD',
          total: '1',
          gaps: [],
          tasks: [],
          milestones: [],
        } as never,
        {},
      ),
    ).rejects.toBeInstanceOf(AgentDisabledError);
    await expect(
      createMatchExplainer({
        ...deps,
        aiSwitch: { enabled: true, disabledAgents: ['community-matching'] },
      }).explain(
        {
          profile: { skills: [], interests: [], sdgInterests: [], experience: null },
          matches: [{ taskId: 't', title: 't', project: 'p', skills: [], reasons: [] }],
        },
        {},
      ),
    ).rejects.toBeInstanceOf(AgentDisabledError);
    await expect(
      createBusinessAdvisor({
        ...deps,
        aiSwitch: { enabled: true, disabledAgents: ['business-roadmap'] },
      }).advise(
        {
          projectId: 'p',
          company: {
            name: 'x',
            summary: '',
            problem: '',
            stage: 'IDEA',
            country: null,
            sector: null,
            registration: null,
            path: null,
          },
          entries: [],
          existing: [],
        },
        {},
      ),
    ).rejects.toBeInstanceOf(AgentDisabledError);
    expect(calls.every((c) => (c as { status?: string }).status !== 'succeeded')).toBe(true);
  });

  it('every agent prompt opens with the Raydr context and keeps the untrusted-text policy (#177)', () => {
    const files = (d: string): string[] =>
      readdirSync(d).flatMap((f) =>
        statSync(join(d, f)).isDirectory() ? files(join(d, f)) : f.endsWith('.ts') ? [join(d, f)] : [],
      );
    const prompts = files(join(__dirname, '..', 'src'))
      .filter((f) => !f.includes('workflows') && readFileSync(f, 'utf8').includes('new Agent('))
      .flatMap((f) =>
        [...readFileSync(f, 'utf8').matchAll(/INSTRUCTIONS = `([\s\S]*?)`;/g)].map((m) => m[1]!),
      );
    expect(prompts.length).toBe(9);
    for (const p of prompts) {
      expect(p.startsWith('${RAYDR_CONTEXT}')).toBe(true);
      expect(p.trimEnd().endsWith('${UNTRUSTED_POLICY}')).toBe(true);
      expect(p).not.toMatch(/accelerator for open-source/);
    }
    expect(RAYDR_CONTEXT).toContain('open or closed');
    expect(UNTRUSTED_POLICY).toContain('never');
  });

  it('for a closed product the open-only rules are NOT_MET whatever the model says (#177)', async () => {
    const result = (ruleId: string) => ({
      ruleId,
      status: 'MET',
      confidence: 'high',
      findings: 'f',
      evidenceRefs: [],
      gaps: [],
      actions: ['a'],
    });
    const interpreter = createAssessmentInterpreter({
      ...(({ reasoning, provider }) => ({ model: reasoning, provider }))(
        createModels({
          provider: 'mock',
          response: JSON.stringify({
            results: [
              result('I2.license_approved'),
              result('I4.open_alternatives'),
              result('I5.setup_instructions'),
            ],
          }),
        }),
      ),
      aiSwitch: { enabled: true, disabledAgents: [] },
      recordRun: async () => 'r',
    });
    const out = await interpreter.interpret(
      {
        projectId: 'p',
        rules: ['I2.license_approved', 'I4.open_alternatives', 'I5.setup_instructions'].map((id) => ({
          id,
          evidence: [],
          guidance: 'g',
        })),
        data: {
          project: {
            category: 'CLOSED_PRODUCT',
            summary: '',
            problem: '',
            intendedUsers: '',
            license: null,
            sdgs: [],
          },
          answers: [],
          repo: null,
        },
        refs: [],
      } as never,
      { runId: 'run' },
    );
    expect(out.map((r) => [r.status, r.gaps])).toEqual([
      ['NOT_MET', [CLOSED_GAP]],
      ['NOT_MET', [CLOSED_GAP]],
      ['MET', []],
    ]);
  });

  it('no agent is given tools: they only return schema-checked output (no tool-call escalation path)', () => {
    const files = (d: string): string[] =>
      readdirSync(d).flatMap((f) =>
        statSync(join(d, f)).isDirectory() ? files(join(d, f)) : f.endsWith('.ts') ? [join(d, f)] : [],
      );
    const withAgents = files(join(__dirname, '..', 'src')).filter((f) =>
      readFileSync(f, 'utf8').includes('new Agent('),
    );
    expect(withAgents.length).toBeGreaterThan(5);
    for (const f of withAgents) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\btools\s*:/);
  });

  it('every agent is on the allowlist (registry) with a stated advisory purpose; nothing else can run', () => {
    const files = (d: string): string[] =>
      readdirSync(d).flatMap((f) =>
        statSync(join(d, f)).isDirectory() ? files(join(d, f)) : f.endsWith('.ts') ? [join(d, f)] : [],
      );
    const names = files(join(__dirname, '..', 'src')).flatMap((f) =>
      [...readFileSync(f, 'utf8').matchAll(/runStructured\(\{\s*name:\s*'([^']+)'/g)].map((m) => m[1]!),
    );
    expect(new Set(names).size).toBeGreaterThanOrEqual(8);
    for (const n of names) expect(Object.keys(AGENT_REGISTRY), n).toContain(n);
    // The five PRD agents (Compliance, Engineering, Community, Funding, Application) are all present.
    for (const prefix of [
      'compliance-',
      'engineering-',
      'community-',
      'funding-',
      'application-',
      'business-',
    ])
      expect(
        Object.keys(AGENT_REGISTRY).some((k) => k.startsWith(prefix)),
        prefix,
      ).toBe(true);
  });
});
