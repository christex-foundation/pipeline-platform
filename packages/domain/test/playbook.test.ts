import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPlaybookService, createRoadmapService, type Actor } from '../src';
import { startHarness, type Harness } from './harness';

let h: Harness;
let owner: Actor;
let admin: Actor;
const playbook = () => createPlaybookService({ uow: h.uow, clock: h.clock });
const roadmaps = () => createRoadmapService({ uow: h.uow, clock: h.clock });
const id = (a: Actor) => (a as { userId: string }).userId;
const days = (n: number) => new Date(h.clock.now().getTime() + n * 864e5);

const entry = (key: string, over: object = {}) =>
  h.prisma.playbookEntry.create({
    data: {
      key,
      stage: 'IDEA',
      area: 'CUSTOMERS',
      title: `Milestone ${key}`,
      why: 'Because.',
      doneWhen: 'When it is done.',
      suggestedTasks: ['First task', 'Second task'],
      status: 'PUBLISHED',
      ...over,
    },
  });
const project = async (slug: string, profile: object = {}) =>
  (
    await h.prisma.project.create({
      data: {
        slug,
        name: slug,
        state: 'APPROVED',
        ownerUserId: id(owner),
        members: { create: { userId: id(owner), role: 'OWNER' } },
        companyProfile: { create: profile },
      },
    })
  ).id;
const suggestions = async (projectId: string) =>
  (await roadmaps().list(owner, projectId)).roadmaps.flatMap((r) => r.milestones);

beforeAll(async () => {
  h = await startHarness();
  owner = await h.user('pb-owner@example.org');
  const a = await h.user('pb-admin@example.org', ['ADMIN']);
  admin = { ...a, elevatedUntil: days(1) } as Actor;
});
afterAll(() => h?.stop());

describe('playbook', () => {
  it('suggests the published entries that fit the company when a stage is planned', async () => {
    await entry('general');
    await entry('ghana-only', { countries: ['GH'] });
    await entry('sl-health', { countries: ['SL'], sectors: ['HEALTH'] });
    await entry('investors-only', { paths: ['INVESTORS'] });
    await entry('other-stage', { stage: 'MVP' });
    await entry('draft', { status: 'DRAFT' });
    await entry('retired', { status: 'RETIRED' });
    const projectId = await project('pb-clinic', { country: 'SL', sector: 'HEALTH', path: 'SALES' });
    const created = await roadmaps().create(owner, projectId, { stage: 'IDEA', title: 'Idea' });
    expect(created.suggested).toBe(2);
    const got = await suggestions(projectId);
    expect(got.map((m) => m.playbookEntry?.key).sort()).toEqual(['general', 'sl-health']);
    expect(got.every((m) => m.state === 'PROPOSED' && m.source === 'PLAYBOOK' && m.isPrivate)).toBe(true);
  });

  it('gives a company that answered nothing only the general entries', async () => {
    const projectId = await project('pb-blank');
    await roadmaps().create(owner, projectId, { stage: 'IDEA', title: 'Idea' });
    expect((await suggestions(projectId)).map((m) => m.playbookEntry?.key)).toEqual(['general']);
  });

  it('leaves out a legal or tax entry whose check date has passed', async () => {
    const legal = {
      area: 'LEGAL',
      stage: 'GROWTH',
      reviewedBy: 'A. Lawyer',
      sourceUrl: 'https://example.org/law',
    };
    await entry('legal-current', { ...legal, recheckAt: days(30) });
    await entry('legal-overdue', { ...legal, recheckAt: days(-1) });
    const projectId = await project('pb-legal');
    await roadmaps().create(owner, projectId, { stage: 'GROWTH', title: 'Growth' });
    expect((await suggestions(projectId)).map((m) => m.playbookEntry?.key)).toEqual(['legal-current']);
  });

  it('does not bring back an entry the project has already been shown', async () => {
    const projectId = await project('pb-again');
    await roadmaps().create(owner, projectId, { stage: 'IDEA', title: 'Idea' });
    const [m] = await suggestions(projectId);
    await roadmaps().transitionMilestone(owner, m!.id, 'DISMISSED', 'Not for us');
    const second = await roadmaps().create(owner, projectId, { stage: 'IDEA', title: 'Idea again' });
    expect(second.suggested).toBe(0);
  });

  it('adds the suggested tasks on acceptance, and a new version never rewrites the roadmap', async () => {
    const v1 = await entry('versioned', { stage: 'PRODUCT_FIT', title: 'First wording' });
    const projectId = await project('pb-accept');
    await roadmaps().create(owner, projectId, { stage: 'PRODUCT_FIT', title: 'Fit' });
    const [m] = await suggestions(projectId);
    await roadmaps().transitionMilestone(owner, m!.id, 'PLANNED');
    const tasks = await h.prisma.task.findMany({
      where: { roadmapMilestoneId: m!.id },
      orderBy: { createdAt: 'asc' },
    });
    expect(tasks.map((t) => [t.title, t.state, t.isPrivate])).toEqual([
      ['First task', 'OPEN', true],
      ['Second task', 'OPEN', true],
    ]);

    const v2 = await entry('versioned', {
      stage: 'PRODUCT_FIT',
      title: 'Second wording',
      version: 2,
      status: 'DRAFT',
    });
    await playbook().publish(admin, v2.id);
    expect((await h.prisma.playbookEntry.findUniqueOrThrow({ where: { id: v1.id } })).status).toBe('RETIRED');
    const [after] = await suggestions(projectId);
    expect(after).toMatchObject({ title: 'First wording', playbookEntry: { key: 'versioned', version: 1 } });
  });

  it('refuses to publish a legal or tax entry without a reviewer, a source and a check date', async () => {
    const draft = await entry('legal-draft', { area: 'LEGAL', status: 'DRAFT' });
    await expect(playbook().publish(admin, draft.id)).rejects.toMatchObject({
      code: 'playbook.incomplete',
      details: { missing: ['reviewedBy', 'reviewedAt', 'sourceUrl', 'recheckAt'] },
    });
    await h.prisma.playbookEntry.update({
      where: { id: draft.id },
      data: {
        reviewedBy: 'A. Lawyer',
        reviewedAt: days(0),
        sourceUrl: 'https://example.org/act',
        recheckAt: days(180),
      },
    });
    await expect(playbook().publish(admin, draft.id)).resolves.toEqual({ status: 'PUBLISHED' });
    await expect(playbook().publish(admin, draft.id)).rejects.toThrow('playbook.not_draft');
    await expect(playbook().retire(admin, draft.id)).resolves.toEqual({ status: 'RETIRED' });
    expect(await h.prisma.auditEvent.count({ where: { targetId: draft.id } })).toBe(2);
  });

  it('is for admins with a recent second-factor check only', async () => {
    await expect(playbook().list(owner)).rejects.toThrow();
    await expect(playbook().list({ ...admin, elevatedUntil: undefined } as Actor)).rejects.toThrow();
    expect((await playbook().list(admin, { status: 'DRAFT' })).map((e) => e.key)).toEqual(['draft']);
  });
});
