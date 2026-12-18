import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createActivityService,
  createContributorService,
  createExportService,
  createNotificationService,
  createPublicDiscoveryService,
  createTaskDiscoveryService,
} from '../src';
import { startHarness, type Harness } from './harness';

/**
 * What a visitor can learn about a closed product backed by a private repository (#178): nothing that comes from
 * the repository (file paths, pull request titles, the repository itself) and no score against the DPG Standard.
 */
let h: Harness;
let taskId: string;

beforeAll(async () => {
  h = await startHarness();
  const owner = await h.user('closed-owner@example.org');
  const dev = await h.user('closed-dev@example.org');
  const uid = (owner as { userId: string }).userId;
  const devId = (dev as { userId: string }).userId;
  await h.prisma.contributorProfile.create({
    data: { userId: devId, handle: 'closed-dev', publicAttribution: true },
  });
  const p = await h.prisma.project.create({
    data: {
      slug: 'closed-shop',
      name: 'Closed Shop',
      summary: 'A point-of-sale app',
      category: 'CLOSED_PRODUCT',
      state: 'APPROVED',
      approvedAt: h.clock.now(),
      ownerUserId: uid,
      members: { create: { userId: uid, role: 'OWNER' } },
    },
  });
  const inst = await h.prisma.gitHubInstallation.create({
    data: { installationId: 178n, accountLogin: 'shop', accountType: 'Organization' },
  });
  await h.prisma.repository.create({
    data: {
      githubRepoId: 178n,
      installationRowId: inst.id,
      projectId: p.id,
      fullName: 'shop/secret-pos',
      defaultBranch: 'main',
      isPrimary: true,
      private: true,
    },
  });
  await h.prisma.assessmentRun.create({
    data: {
      projectId: p.id,
      standardVersion: '1',
      assessorVersion: '1',
      trigger: 'baseline',
      status: 'COMPLETED',
      isCurrent: true,
      metCount: 6,
      readiness: 67,
      completedAt: h.clock.now(),
    },
  });
  taskId = (
    await h.prisma.task.create({
      data: {
        projectId: p.id,
        title: 'Write a setup guide',
        description: 'Explain how to install it.',
        state: 'OPEN',
        source: 'AI',
        guidance: {
          why: 'Docs',
          affectedFiles: ['src/billing/secret-ledger.ts'],
          acceptanceCriteria: ['A guide'],
        },
      },
    })
  ).id;
  const contribution = {
    projectId: p.id,
    contributorUserId: devId,
    type: 'CODE',
    status: 'VERIFIED',
    verifiedAt: h.clock.now(),
  } as const;
  await h.prisma.contribution.create({
    data: { ...contribution, title: 'Fix secret ledger rounding', githubPrId: 9001n },
  });
  await h.prisma.contribution.create({
    data: { ...contribution, contributorUserId: uid, title: 'Translated the guide', type: 'DOCS' },
  });
}, 120_000);
afterAll(() => h?.stop());

describe('closed product with a private repository: what the public sees (#178)', () => {
  const everything = async () => {
    const discovery = createPublicDiscoveryService({ uow: h.uow, clock: h.clock });
    const exports = createExportService({ uow: h.uow, clock: h.clock });
    return {
      page: await discovery.getBySlug('closed-shop'),
      list: (await discovery.list({ q: 'point-of-sale' })).items,
      repo: await discovery.github('closed-shop'),
      task: await createTaskDiscoveryService({ uow: h.uow, clock: h.clock }).detail(taskId),
      feed: await createActivityService({ uow: h.uow, clock: h.clock }).publicFeed('closed-shop'),
      profile: await createContributorService({ uow: h.uow, clock: h.clock } as never).publicPortfolio(
        'closed-dev',
      ),
      datasets: [
        await exports.dataset('projects'),
        await exports.dataset('assessments'),
        await exports.dataset('tasks'),
      ],
    };
  };

  it('nothing from the repository reaches a visitor', async () => {
    const all = await everything();
    const text = JSON.stringify(all, (_k, v) => (typeof v === 'bigint' ? v.toString() : v));
    for (const secret of ['secret-pos', 'secret-ledger', 'Fix secret ledger rounding', 'src/billing'])
      expect(text).not.toContain(secret);
    expect(all.repo).toBeNull();
    expect(all.task.guidance.affectedFiles).toEqual([]);
    expect(all.task.github).toBeNull();
    // The task page tells an outsider the code is private and how they get in (#179).
    expect(all.task.privateCode).toBe(true);
    const project = await h.prisma.project.findUniqueOrThrow({ where: { slug: 'closed-shop' } });
    await createNotificationService({
      uow: h.uow,
      email: h.email,
      clock: h.clock,
      appUrl: 'http://t',
    }).handle('task.assignment_decided', taskId, {
      projectId: project.id,
      userId: project.ownerUserId,
      approved: true,
    });
    expect((await h.prisma.notification.findFirstOrThrow({ where: { type: 'task.assignment' } })).title).toBe(
      'You can start on your Closed Shop task once the team invites you to their private repository',
    );
    // The founder's own words and work that isn't a pull request still show.
    expect(all.task.title).toBe('Write a setup guide');
    expect(all.feed.items.map((i) => i.text).sort()).toEqual(['Merged pull request', 'Translated the guide']);
    expect(all.profile.contributions.map((c) => c.title)).toEqual(['Merged pull request']);
  });

  it('no score against the standard is published for a closed product', async () => {
    const all = await everything();
    expect(all.page.assessment).toBeNull();
    expect(all.list.find((p) => p.slug === 'closed-shop')?.assessment).toBeNull();
    expect(all.datasets[0]!.find((r) => r.slug === 'closed-shop')).toMatchObject({
      readiness: null,
      met_indicators: null,
    });
    expect(all.datasets[1]!.filter((r) => r.project_slug === 'closed-shop')).toEqual([]);
    expect(all.feed.items.some((i) => i.kind === 'assessment')).toBe(false);
  });
});
