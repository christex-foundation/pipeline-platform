import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createExportService,
  createRoadmapService,
  createTaskService,
  milestoneReady,
  type Actor,
} from '../src';
import { startHarness, type Harness } from './harness';

let h: Harness;
let projectId: string;
let otherProjectId: string;
let owner: Actor;
let stranger: Actor;
const roadmaps = () => createRoadmapService({ uow: h.uow, clock: h.clock });
const tasks = () => createTaskService({ uow: h.uow, clock: h.clock });

beforeAll(async () => {
  h = await startHarness();
  owner = await h.user('owner@example.org');
  stranger = await h.user('stranger@example.org');
  const ownerId = (owner as { userId: string }).userId;
  const project = (slug: string) =>
    h.prisma.project.create({
      data: {
        slug,
        name: slug,
        state: 'APPROVED',
        ownerUserId: ownerId,
        members: { create: { userId: ownerId, role: 'OWNER' } },
      },
    });
  projectId = (await project('shop')).id;
  otherProjectId = (await project('other')).id;
}, 120_000);
afterAll(() => h?.stop());

describe('milestoneReady', () => {
  const base = { evidenceUrl: null, metricTarget: null, metricCurrent: null, tasks: [] };
  it('tasks: needs at least one accepted task and none still in play', () => {
    const m = (...states: string[]) =>
      milestoneReady({ ...base, completion: 'TASKS', tasks: states.map((state) => ({ state })) });
    expect(m()).toBe(false);
    expect(m('ACCEPTED', 'OPEN')).toBe(false);
    expect(m('CLOSED', 'DEFERRED')).toBe(false);
    expect(m('ACCEPTED', 'CLOSED', 'DEFERRED')).toBe(true);
  });
  it('document: needs a link; number: needs the target reached', () => {
    expect(milestoneReady({ ...base, completion: 'DOCUMENT' })).toBe(false);
    expect(milestoneReady({ ...base, completion: 'DOCUMENT', evidenceUrl: 'https://x.test/a' })).toBe(true);
    expect(milestoneReady({ ...base, completion: 'METRIC', metricTarget: 20, metricCurrent: 14 })).toBe(
      false,
    );
    expect(milestoneReady({ ...base, completion: 'METRIC', metricTarget: 20, metricCurrent: 20 })).toBe(true);
    expect(milestoneReady({ ...base, completion: 'METRIC', metricCurrent: 5 })).toBe(false);
  });
});

describe('roadmaps by stage (#184)', () => {
  let ideaId: string;
  let mvpId: string;
  let customersId: string;

  it('the first roadmap becomes the current stage and later ones wait', async () => {
    const svc = roadmaps();
    const idea = await svc.create(owner, projectId, { stage: 'IDEA', title: 'Idea' });
    const mvp = await svc.create(owner, projectId, { stage: 'MVP', title: 'Get the MVP ready' });
    expect([idea.status, mvp.status]).toEqual(['CURRENT', 'PLANNED']);
    [ideaId, mvpId] = [idea.id, mvp.id];
    const { roadmaps: list } = await svc.list(owner, projectId);
    expect(list.map((x) => [x.title, x.position, x.status])).toEqual([
      ['Idea', 0, 'CURRENT'],
      ['Get the MVP ready', 1, 'PLANNED'],
    ]);
  });

  it('is hidden from non-members, who can change nothing', async () => {
    const svc = roadmaps();
    await expect(svc.list(stranger, projectId)).rejects.toMatchObject({ code: 'project.not_found' });
    await expect(svc.create(stranger, projectId, { stage: 'MVP', title: 'Mine' })).rejects.toMatchObject({
      code: 'project.not_found',
    });
    await expect(svc.activate(stranger, mvpId)).rejects.toMatchObject({ code: 'roadmap.not_found' });
    await expect(
      svc.addMilestone(stranger, ideaId, { title: 'Sneak in', area: 'PRODUCT' }),
    ).rejects.toMatchObject({ code: 'roadmap.not_found' });
  });

  it('a number milestone is done only when the number reaches its target', async () => {
    const svc = roadmaps();
    await expect(
      svc.addMilestone(owner, ideaId, {
        title: 'Talk to customers',
        area: 'CUSTOMERS',
        completion: 'METRIC',
      }),
    ).rejects.toMatchObject({ code: 'roadmap.metric_required' });
    const m = await svc.addMilestone(owner, ideaId, {
      title: 'Talk to 20 possible customers',
      area: 'CUSTOMERS',
      completion: 'METRIC',
      metricLabel: 'conversations',
      metricTarget: 20,
    });
    customersId = m.id;
    await svc.updateMilestone(owner, m.id, 0, { metricCurrent: 14 });
    await expect(svc.transitionMilestone(owner, m.id, 'DONE')).rejects.toMatchObject({
      code: 'roadmap.milestone_not_ready',
    });
    await expect(svc.updateMilestone(owner, m.id, 0, { metricCurrent: 20 })).rejects.toMatchObject({
      code: 'roadmap.milestone_changed',
    });
    await svc.updateMilestone(owner, m.id, 1, { metricCurrent: 20 });
    expect(await svc.transitionMilestone(owner, m.id, 'DONE')).toEqual({ state: 'DONE' });
    const row = await h.prisma.roadmapMilestone.findUniqueOrThrow({ where: { id: m.id } });
    expect(row.completedById).toBe((owner as { userId: string }).userId);
    // Reopening clears who finished it and when.
    await svc.transitionMilestone(owner, m.id, 'PLANNED');
    expect(await h.prisma.roadmapMilestone.findUniqueOrThrow({ where: { id: m.id } })).toMatchObject({
      state: 'PLANNED',
      completedAt: null,
      completedById: null,
    });
    await svc.transitionMilestone(owner, m.id, 'DONE');
  });

  it('a document milestone needs its link', async () => {
    const svc = roadmaps();
    const m = await svc.addMilestone(owner, ideaId, {
      title: 'Write the one-page plan',
      area: 'BUSINESS',
      completion: 'DOCUMENT',
    });
    await expect(svc.transitionMilestone(owner, m.id, 'DONE')).rejects.toMatchObject({
      code: 'roadmap.milestone_not_ready',
    });
    await svc.updateMilestone(owner, m.id, 0, { evidenceUrl: 'https://docs.example.org/plan' });
    expect(await svc.transitionMilestone(owner, m.id, 'DONE')).toEqual({ state: 'DONE' });
  });

  it('a task milestone follows its tasks, and a task can only join a milestone of its own project', async () => {
    const svc = roadmaps();
    const m = await svc.addMilestone(owner, ideaId, { title: 'Build a clickable demo', area: 'PRODUCT' });
    const elsewhere = await svc.create(owner, otherProjectId, { stage: 'IDEA', title: 'Idea' });
    const foreign = await svc.addMilestone(owner, elsewhere.id, { title: 'Not ours', area: 'PRODUCT' });
    await expect(
      tasks().create(owner, projectId, { title: 'Design the screens', roadmapMilestoneId: foreign.id }),
    ).rejects.toMatchObject({ code: 'task.unknown_milestone' });

    const t = await tasks().create(owner, projectId, {
      title: 'Design the screens',
      roadmapMilestoneId: m.id,
    });
    const loose = await tasks().create(owner, projectId, { title: 'Tidy the README' });
    await expect(
      tasks().update(owner, loose.id, 0, { roadmapMilestoneId: foreign.id }),
    ).rejects.toMatchObject({ code: 'task.unknown_milestone' });
    await tasks().update(owner, loose.id, 0, { roadmapMilestoneId: m.id });

    const milestone = async () =>
      (await svc.list(owner, projectId)).roadmaps[0]!.milestones.find((x) => x.id === m.id)!;
    expect((await milestone()).tasks.map((x) => x.title).sort()).toEqual([
      'Design the screens',
      'Tidy the README',
    ]);
    expect((await milestone()).ready).toBe(false);
    for (const to of ['IN_PROGRESS', 'IN_REVIEW', 'ACCEPTED'] as const)
      await tasks().transition(owner, t.id, to);
    await expect(svc.transitionMilestone(owner, m.id, 'DONE')).rejects.toMatchObject({
      code: 'roadmap.milestone_not_ready',
    });
    // Taking the unfinished task out of the milestone leaves only accepted work.
    await tasks().update(owner, loose.id, 1, { roadmapMilestoneId: null });
    expect((await milestone()).ready).toBe(true);
    expect(await svc.transitionMilestone(owner, m.id, 'DONE')).toEqual({ state: 'DONE' });
  });

  it('suggestions wait as proposals until a person accepts or dismisses them', async () => {
    const svc = roadmaps();
    const { ids } = await svc.proposeMilestones(mvpId, 'AGENT', [
      { title: 'Get 5 people testing it', area: 'CUSTOMERS' },
      { title: 'Open a company bank account', area: 'MONEY' },
    ]);
    await expect(svc.transitionMilestone(owner, ids[0]!, 'DONE')).rejects.toMatchObject({
      code: 'roadmap.milestone.invalid_transition',
    });
    await svc.transitionMilestone(owner, ids[0]!, 'PLANNED');
    await svc.transitionMilestone(owner, ids[1]!, 'DISMISSED', '  Not registered yet ');
    const rows = await h.prisma.roadmapMilestone.findMany({
      where: { id: { in: ids } },
      orderBy: { position: 'asc' },
    });
    expect(rows.map((x) => [x.source, x.state, x.dismissReason])).toEqual([
      ['AGENT', 'PLANNED', null],
      ['AGENT', 'DISMISSED', 'Not registered yet'],
    ]);
  });

  it('moving stage is never blocked: it reports what is unfinished and can carry it over', async () => {
    const svc = roadmaps();
    const open = await svc.addMilestone(owner, ideaId, { title: 'Pick a name', area: 'BUSINESS' });
    const left = await svc.activate(owner, mvpId);
    expect(left).toEqual({ unfinished: [{ id: open.id, title: 'Pick a name' }], carriedOver: false });
    let { roadmaps: list } = await svc.list(owner, projectId);
    expect(list.map((x) => x.status)).toEqual(['DONE', 'CURRENT']);
    expect(list[0]!.milestones.map((x) => x.id)).toContain(open.id);
    expect(await svc.activate(owner, mvpId)).toEqual({ unfinished: [], carriedOver: false });

    // Back to the idea stage, then forward again, this time bringing the open milestones along.
    await svc.activate(owner, ideaId);
    const again = await svc.activate(owner, mvpId, { carryOver: true });
    expect(again.carriedOver).toBe(true);
    expect(again.unfinished.map((x) => x.title)).toEqual(['Pick a name']);
    ({ roadmaps: list } = await svc.list(owner, projectId));
    expect(list.filter((x) => x.status === 'CURRENT').map((x) => x.id)).toEqual([mvpId]);
    const mvp = list[1]!.milestones;
    expect(mvp.at(-1)).toMatchObject({ id: open.id, position: mvp.length - 1 });
    // Finished work stays where it was done.
    expect(list[0]!.milestones.map((x) => x.id)).toContain(customersId);
    expect(list[0]!.milestones.every((x) => x.state === 'DONE')).toBe(true);
  });

  it('edits are optimistic and the owner export includes roadmaps', async () => {
    const svc = roadmaps();
    const { revision } = (await svc.list(owner, projectId)).roadmaps[1]!;
    expect(await svc.update(owner, mvpId, revision, { goal: 'Five people using it every week' })).toEqual({
      revision: revision + 1,
    });
    await expect(svc.update(owner, mvpId, 0, { title: 'Stale' })).rejects.toMatchObject({
      code: 'roadmap.changed',
    });
    const bundle = (await createExportService({ uow: h.uow, clock: h.clock }).projectExport(
      owner,
      projectId,
    )) as unknown as { project: { roadmaps: { goal: string; milestones: unknown[] }[] } };
    expect(bundle.project.roadmaps).toHaveLength(2);
    expect(bundle.project.roadmaps[1]!.goal).toBe('Five people using it every week');
    expect(bundle.project.roadmaps[1]!.milestones.length).toBeGreaterThan(0);
  });
});
