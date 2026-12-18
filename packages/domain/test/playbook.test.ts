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
    await expect(playbook().publish(admin, draft.id)).resolves.toEqual({ id: draft.id });
    await expect(playbook().publish(admin, draft.id)).rejects.toThrow('playbook.not_draft');
    await expect(playbook().retire(admin, draft.id)).resolves.toEqual({ id: draft.id });
    expect(await h.prisma.auditEvent.count({ where: { targetId: draft.id } })).toBe(2);
  });

  it('is for admins with a recent second-factor check only', async () => {
    await expect(playbook().overview(owner)).rejects.toThrow();
    await expect(playbook().overview({ ...admin, elevatedUntil: undefined } as Actor)).rejects.toThrow();
    await expect(playbook().overview(admin)).resolves.toBeTruthy();
  });

  const fields = {
    stage: 'MATURITY' as const,
    area: 'BUSINESS' as const,
    countries: ['GH'],
    sectors: [],
    paths: [],
    title: 'Written in the editor',
    why: 'Because.',
    doneWhen: 'When done.',
    evidenceNeeded: '',
    suggestedTasks: [],
    completion: 'TASKS' as const,
    metricLabel: null,
    metricTarget: null,
    sourceUrl: null,
    reviewedBy: null,
    reviewedAt: null,
    recheckAt: null,
  };

  it('writes a draft, publishes it, and starts the next version as a new draft', async () => {
    const { id } = await playbook().createDraft(admin, 'edited', fields);
    await expect(playbook().createDraft(admin, 'edited', fields)).rejects.toThrow('playbook.key_taken');
    await playbook().updateDraft(admin, id, { ...fields, title: 'Reworded' });
    await playbook().publish(admin, id);
    await expect(playbook().updateDraft(admin, id, fields)).rejects.toThrow('playbook.not_draft');

    const next = await playbook().revise(admin, id);
    await expect(playbook().revise(admin, id)).rejects.toThrow('playbook.draft_exists');
    const got = await playbook().get(admin, next.id);
    expect(got.entry).toMatchObject({ key: 'edited', version: 2, status: 'DRAFT', title: 'Reworded' });
    expect(got.versions.map((v) => [v.version, v.status])).toEqual([
      [2, 'DRAFT'],
      [1, 'PUBLISHED'],
    ]);
    const row = (await playbook().overview(admin)).entries.find((e) => e.key === 'edited');
    expect(row).toMatchObject({ id, status: 'PUBLISHED', draftId: next.id });
  });

  it('tests a draft against sample companies and compares it with the published version', async () => {
    const [v1] = await h.prisma.playbookEntry.findMany({ where: { key: 'edited', version: 1 } });
    const [v2] = await h.prisma.playbookEntry.findMany({ where: { key: 'edited', version: 2 } });
    await playbook().updateDraft(admin, v2!.id, { ...fields, countries: ['SL'] });
    const { samples } = await playbook().get(admin, v2!.id);
    const by = Object.fromEntries(samples.map((x) => [x.key, [x.suggested, x.publishedSuggested]]));
    expect(by).toEqual({
      unanswered: [false, false],
      freetownShop: [true, false],
      freetownClinic: [true, false],
      accraFintech: [false, true],
      secondCountry: [true, false],
    });
    expect(v1!.status).toBe('PUBLISHED');
  });

  it('shows how founders responded without saying who, and what is due a check', async () => {
    const e = await entry('feedback', { stage: 'NEW_COUNTRY', recheckAt: days(10) });
    await entry('feedback-later', { stage: 'NEW_COUNTRY', recheckAt: days(200) });
    for (const [slug, act] of [
      ['pb-f1', 'accept'],
      ['pb-f2', 'edit'],
      ['pb-f3', 'dismiss'],
      ['pb-f4', 'wait'],
    ] as const) {
      const projectId = await project(slug);
      await roadmaps().create(owner, projectId, { stage: 'NEW_COUNTRY', title: 'New country' });
      const m = (await suggestions(projectId)).find((x) => x.playbookEntry?.key === 'feedback')!;
      if (act === 'dismiss')
        await roadmaps().transitionMilestone(owner, m.id, 'DISMISSED', 'We already did this');
      if (act === 'edit')
        await roadmaps().updateMilestone(owner, m.id, m.revision, { title: 'Our own wording' });
      if (act === 'accept' || act === 'edit') await roadmaps().transitionMilestone(owner, m.id, 'PLANNED');
    }
    const got = await playbook().get(admin, e.id);
    expect(got.feedback).toEqual({ waiting: 1, accepted: 2, edited: 1, dismissed: 1 });
    expect(got.reasons).toEqual(['We already did this']);
    expect(JSON.stringify(got)).not.toContain('pb-f3');
    const { due, entries } = await playbook().overview(admin);
    const dueTitles = due.map((d) => d.title);
    expect(dueTitles).toContain('Milestone feedback');
    expect(dueTitles).not.toContain('Milestone feedback-later');
    expect(due.find((d) => d.title === 'Milestone legal-overdue')?.overdue).toBe(true);
    expect(entries.find((x) => x.key === 'feedback')!.feedback.accepted).toBe(2);
  });
});
