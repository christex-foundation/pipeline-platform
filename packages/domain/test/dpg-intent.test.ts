import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createAssessmentService,
  createEngineeringService,
  createPublicDiscoveryService,
  createTaskService,
  type Actor,
  type AssessmentInterpreter,
} from '../src';
import { startHarness, type Harness } from './harness';

/** A project is measured against the DPG Standard only when its owner plans to apply. */
let h: Harness;
let owner: Actor & { kind: 'user' };
let projectId: string;
const asked: string[][] = [];
const interpreter = {
  interpret: async ({ rules }: { rules: { id: string }[] }) => {
    asked.push(rules.map((r) => r.id));
    return [];
  },
} as unknown as AssessmentInterpreter;
const assessment = () => createAssessmentService({ uow: h.uow, clock: h.clock, interpreter });
const current = () => h.prisma.assessmentRun.findFirstOrThrow({ where: { projectId, isCurrent: true } });
const runQueued = async () => {
  const run = await h.prisma.assessmentRun.findFirstOrThrow({ where: { projectId, status: 'QUEUED' } });
  expect(await assessment().execute(run.id)).toBe('completed');
  await createEngineeringService({ uow: h.uow }).proposeFromRun(run.id);
};
const proposedRules = async () =>
  (await createTaskService({ uow: h.uow, clock: h.clock }).list(owner, projectId)).tasks.flatMap((t) =>
    t.indicators.map((i) => i.ruleId),
  );
const publicScore = async () =>
  (await createPublicDiscoveryService({ uow: h.uow, clock: h.clock }).getBySlug('shop')).assessment;

beforeAll(async () => {
  h = await startHarness();
  owner = await h.user('owner@example.org');
  projectId = (
    await h.prisma.project.create({
      data: {
        slug: 'shop',
        name: 'Shop',
        category: 'CLOSED_PRODUCT',
        state: 'APPROVED',
        ownerUserId: owner.userId,
        members: { create: { userId: owner.userId, role: 'OWNER' } },
      },
    })
  ).id;
}, 120_000);
afterAll(() => h?.stop());

describe('planning to apply to the DPG Registry', () => {
  it('not answered: only product checks run, with no score and no license or SDG tasks', async () => {
    await assessment().requestSystemRun(projectId, 'baseline', 'approved');
    await runQueued();
    expect(await current()).toMatchObject({ readiness: null, metCount: null });
    expect(asked.at(-1)).toContain('I5.setup_instructions');
    expect(asked.at(-1)).not.toContain('I8.open_standards');
    const rules = await proposedRules();
    expect(rules).toContain('I5.readme_present');
    for (const id of [
      'I1.sdg_selected',
      'I2.license_file_present',
      'I2.license_approved',
      'I3.owner_declared',
    ])
      expect(rules).not.toContain(id);
    const d = await assessment().dashboard(owner, projectId);
    expect([d.dpg, d.areas]).toEqual([false, ['2', '4', '5', '6', '7', '8', '9']]);
    expect(d.standard.questions.map((q) => q.id)).not.toContain('i3.owner');
    expect(d.standard.questions.map((q) => q.id)).toContain('i6.non_pii_data');
    expect(await publicScore()).toBeNull();
  });

  it('yes: a full check runs and the score appears', async () => {
    h.advance(1000);
    await assessment().setDpgIntent(owner, projectId, true);
    await runQueued();
    expect((await current()).readiness).toBe(0);
    expect(asked.at(-1)).toContain('I8.open_standards');
    expect(await proposedRules()).toContain('I1.sdg_selected');
    expect(await publicScore()).toMatchObject({ readiness: 0 });
  });

  it('back to no: the score and the DPG proposals go at once, before the new check has run', async () => {
    h.advance(1000);
    await assessment().setDpgIntent(owner, projectId, false);
    expect(await publicScore()).toBeNull();
    expect(await proposedRules()).not.toContain('I1.sdg_selected');
    const d = await assessment().dashboard(owner, projectId);
    expect(d.current).toMatchObject({ readiness: null, metCount: null });
    expect(d.current!.rules.map((r) => r.ruleId)).not.toContain('I1.sdg_selected');
    // The same answer again starts nothing.
    const before = await h.prisma.assessmentRun.count({ where: { projectId } });
    await assessment().setDpgIntent(owner, projectId, false);
    expect(await h.prisma.assessmentRun.count({ where: { projectId } })).toBe(before);
  });

  it('a stranger cannot change it', async () => {
    const other = await h.user('other@example.org');
    await expect(assessment().setDpgIntent(other, projectId, true)).rejects.toMatchObject({
      code: 'project.not_found',
    });
  });
});
