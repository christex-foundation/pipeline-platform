import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  TASK_PUBLISH_ISSUE,
  createActivityService,
  createContributionService,
  createExportService,
  createGitHubService,
  createRoadmapService,
  createTaskDiscoveryService,
  createTaskService,
  type Actor,
  type GitHubClient,
} from '../src';
import { startHarness, type Harness } from './harness';

let h: Harness;
let projectId: string;
let owner: Actor & { userId: string };
let dev: Actor & { userId: string };
let issuesCreated = 0;
const tasks = () => createTaskService({ uow: h.uow, clock: h.clock });
const contributions = () => createContributionService({ uow: h.uow, clock: h.clock });
const discovery = () => createTaskDiscoveryService({ uow: h.uow });
const github = () =>
  createGitHubService({
    uow: h.uow,
    clock: h.clock,
    github: {
      getInstallation: async () => ({
        id: 9,
        accountLogin: 'org',
        accountType: 'Organization',
        suspended: false,
        permissions: { issues: 'write' },
      }),
      findIssueByMarker: async () => null,
      createIssue: async () => ({ number: 100 + ++issuesCreated }),
    } as unknown as GitHubClient,
    signer: { sign: () => '', verify: () => null },
    verifier: { verify: () => true },
  });
const publishRequests = (taskId: string) =>
  h.prisma.outboxEvent.count({ where: { type: TASK_PUBLISH_ISSUE, aggregateId: taskId } });

beforeAll(async () => {
  h = await startHarness();
  owner = (await h.user('owner@example.org')) as typeof owner;
  dev = (await h.user('dev@example.org')) as typeof dev;
  const p = await h.prisma.project.create({
    data: {
      dpgIntent: true,
      slug: 'shop',
      name: 'Shop',
      summary: 'A corner shop app',
      state: 'APPROVED',
      ownerUserId: owner.userId,
      members: { create: { userId: owner.userId, role: 'OWNER' } },
    },
  });
  projectId = p.id;
  const inst = await h.prisma.gitHubInstallation.create({
    data: { installationId: 9n, accountLogin: 'org', accountType: 'Organization' },
  });
  await h.prisma.repository.create({
    data: {
      githubRepoId: 900n,
      installationRowId: inst.id,
      projectId,
      fullName: 'org/shop',
      defaultBranch: 'main',
      isPrimary: true,
    },
  });
  // Publishing is on from the start: the risky case is a private task on a project that auto-publishes.
  await tasks().setIssuePublishing(owner, projectId, true);
}, 120_000);
afterAll(() => h?.stop());

describe('private tasks (#185)', () => {
  let secretId: string;
  let publicId: string;

  it('never appears in task search, recommendations, the task page or the open dataset', async () => {
    publicId = (await tasks().create(owner, projectId, { title: 'Fix the checkout button' })).id;
    secretId = (
      await tasks().create(owner, projectId, { title: 'Register with the tax office', isPrivate: true })
    ).id;

    expect((await discovery().list({})).map((t) => t.title)).toEqual(['Fix the checkout button']);
    expect((await discovery().recommended(dev)).map((m) => m.task.title)).not.toContain(
      'Register with the tax office',
    );
    await expect(discovery().detail(secretId)).rejects.toMatchObject({ code: 'task.not_found' });
    expect((await discovery().detail(publicId)).title).toBe('Fix the checkout button');
    const dataset = await createExportService({ uow: h.uow, clock: h.clock }).dataset('tasks');
    expect(dataset.map((t) => t.title)).toEqual(['Fix the checkout button']);
    // The team still sees both.
    expect((await tasks().list(owner, projectId)).tasks).toHaveLength(2);
  });

  it('is never published to GitHub: not on creation, on reopening, by hand, or by a queued job', async () => {
    expect(await publishRequests(publicId)).toBe(1);
    expect(await publishRequests(secretId)).toBe(0);
    await tasks().transition(owner, secretId, 'CLOSED');
    await tasks().transition(owner, secretId, 'OPEN');
    expect(await publishRequests(secretId)).toBe(0);
    await expect(tasks().publishIssue(owner, secretId)).rejects.toMatchObject({
      code: 'task.private_not_publishable',
    });
    // A request queued while the task was public does nothing once it is private.
    const late = await tasks().create(owner, projectId, { title: 'Draft the shareholder agreement' });
    expect(await publishRequests(late.id)).toBe(1);
    await tasks().update(owner, late.id, 0, { isPrivate: true });
    expect(await github().publishTaskIssue(late.id)).toBe('skipped');
    expect(issuesCreated).toBe(0);
    expect(await github().publishTaskIssue(publicId)).toBe('published');
  });

  it('takes no requests and never becomes a public contribution or feed item', async () => {
    await expect(contributions().requestAssignment(dev, secretId, 'I can help')).rejects.toMatchObject({
      code: 'task.not_found',
    });
    await expect(contributions().requestAssignment(owner, secretId, undefined)).rejects.toMatchObject({
      code: 'task.not_found',
    });
    for (const to of ['IN_PROGRESS', 'IN_REVIEW', 'ACCEPTED'] as const)
      await tasks().transition(owner, secretId, to);
    expect(await h.prisma.contribution.count({ where: { taskId: secretId } })).toBe(0);
    const activity = createActivityService({ uow: h.uow, clock: h.clock });
    expect((await activity.publicFeed('shop')).items.map((i) => i.text)).not.toContain(
      'Register with the tax office',
    );
    expect((await activity.projectFeed(owner, projectId)).items.map((i) => i.text)).toContain(
      'Register with the tax office',
    );
  });

  it('a task with a public issue or a contributor request cannot be made private', async () => {
    const published = await h.prisma.task.findUniqueOrThrow({ where: { id: publicId } });
    await expect(
      tasks().update(owner, publicId, published.revision, { isPrivate: true }),
    ).rejects.toMatchObject({ code: 'task.private_already_published' });

    await tasks().setIssuePublishing(owner, projectId, false);
    const wanted = await tasks().create(owner, projectId, { title: 'Translate the app' });
    await contributions().requestAssignment(dev, wanted.id, 'Me please');
    await expect(tasks().update(owner, wanted.id, 0, { isPrivate: true })).rejects.toMatchObject({
      code: 'task.private_has_request',
    });
  });

  it('making a private task public needs an explicit confirmation', async () => {
    const t = await tasks().create(owner, projectId, { title: 'Plan the price change', isPrivate: true });
    await expect(tasks().update(owner, t.id, 0, { isPrivate: false })).rejects.toMatchObject({
      code: 'task.confirm_public_required',
    });
    await tasks().update(owner, t.id, 0, { isPrivate: false }, undefined, { confirmPublic: true });
    expect((await discovery().list({})).map((x) => x.title)).toContain('Plan the price change');
  });

  it('business milestones are private by default, and their tasks follow', async () => {
    const roadmaps = createRoadmapService({ uow: h.uow, clock: h.clock });
    const { id: roadmapId } = await roadmaps.create(owner, projectId, { stage: 'MVP', title: 'MVP' });
    const add = (title: string, area: 'PRODUCT' | 'LEGAL', isPrivate?: boolean) =>
      roadmaps.addMilestone(owner, roadmapId, { title, area, isPrivate });
    const legal = await add('Register the company', 'LEGAL');
    const product = await add('Ship the first version', 'PRODUCT');
    const openLegal = await add('Publish our terms', 'LEGAL', false);
    const { ids } = await roadmaps.proposeMilestones(roadmapId, 'AGENT', [
      { title: 'Open a bank account', area: 'MONEY' },
    ]);
    const flags = await h.prisma.roadmapMilestone.findMany({
      where: { id: { in: [legal.id, product.id, openLegal.id, ids[0]!] } },
      orderBy: { position: 'asc' },
      select: { isPrivate: true },
    });
    expect(flags.map((m) => m.isPrivate)).toEqual([true, false, false, true]);

    const underLegal = await tasks().create(owner, projectId, {
      title: 'Collect the directors’ IDs',
      roadmapMilestoneId: legal.id,
    });
    const underProduct = await tasks().create(owner, projectId, {
      title: 'Add a receipt screen',
      roadmapMilestoneId: product.id,
    });
    await tasks().update(owner, underProduct.id, 0, { roadmapMilestoneId: legal.id });
    const moved = await h.prisma.task.findMany({
      where: { id: { in: [underLegal.id, underProduct.id] } },
      select: { isPrivate: true },
    });
    expect(moved.map((t) => t.isPrivate)).toEqual([true, true]);
    const titles = (await discovery().list({})).map((t) => t.title);
    expect(titles).not.toContain('Collect the directors’ IDs');
    expect(titles).not.toContain('Add a receipt screen');
  });
});
