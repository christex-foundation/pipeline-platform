import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  companyStage,
  createCompanyProfileService,
  createExportService,
  createRoadmapService,
  type Actor,
} from '../src';
import { startHarness, type Harness } from './harness';

let h: Harness;
let projectId: string;
let owner: Actor;
let contributor: Actor;
let stranger: Actor;
const profiles = () => createCompanyProfileService({ uow: h.uow, clock: h.clock });

beforeAll(async () => {
  h = await startHarness();
  owner = await h.user('owner@example.org');
  contributor = await h.user('contributor@example.org');
  stranger = await h.user('stranger@example.org');
  const id = (a: Actor) => (a as { userId: string }).userId;
  projectId = (
    await h.prisma.project.create({
      data: {
        slug: 'shop',
        name: 'Shop',
        state: 'APPROVED',
        maturity: 'PILOT',
        ownerUserId: id(owner),
        members: {
          create: [
            { userId: id(owner), role: 'OWNER' },
            { userId: id(contributor), role: 'COLLABORATOR' },
          ],
        },
      },
    })
  ).id;
}, 120_000);
afterAll(() => h?.stop());

describe('companyStage', () => {
  it('prefers the current roadmap, then the answer, then maturity', () => {
    const all = { roadmapStage: 'GROWTH', profileStage: 'MVP', maturity: 'IDEA' } as const;
    expect(companyStage(all)).toEqual({ stage: 'GROWTH', source: 'roadmap' });
    expect(companyStage({ ...all, roadmapStage: null })).toEqual({ stage: 'MVP', source: 'profile' });
    expect(companyStage({ maturity: 'PRODUCTION' })).toEqual({ stage: 'PRODUCT_FIT', source: 'maturity' });
    expect(companyStage({ maturity: null })).toBeNull();
  });
});

describe('company profile', () => {
  it('is empty at first, with the stage mapped from maturity', async () => {
    expect(await profiles().get(owner, projectId)).toEqual({
      profile: null,
      stage: { stage: 'FIRST_CUSTOMERS', source: 'maturity' },
    });
  });

  it('hides the project from people outside the team', async () => {
    await expect(profiles().get(stranger, projectId)).rejects.toMatchObject({ code: 'project.not_found' });
    await expect(profiles().save(stranger, projectId, { country: 'SL' })).rejects.toMatchObject({
      code: 'project.not_found',
    });
  });

  it('is hidden from collaborators too, like the rest of the private workspace', async () => {
    await expect(profiles().get(contributor, projectId)).rejects.toMatchObject({ code: 'project.not_found' });
  });

  it('saves answers, keeps fields that are left out and clears with null', async () => {
    await profiles().save(owner, projectId, {
      country: 'SL',
      expansionCountries: ['GH', 'LR'],
      sector: 'COMMERCE',
      registration: 'NOT_REGISTERED',
      path: 'SALES',
      stage: 'MVP',
    });
    const after = await profiles().save(owner, projectId, { path: 'GRANTS', sector: null });
    expect(after.profile).toMatchObject({
      country: 'SL',
      expansionCountries: ['GH', 'LR'],
      sector: null,
      registration: 'NOT_REGISTERED',
      path: 'GRANTS',
    });
    expect(after.stage).toEqual({ stage: 'MVP', source: 'profile' });
  });

  it('follows the current roadmap once there is one', async () => {
    await createRoadmapService({ uow: h.uow, clock: h.clock }).create(owner, projectId, {
      stage: 'GROWTH',
      title: 'Grow',
    });
    expect((await profiles().get(owner, projectId)).stage).toEqual({ stage: 'GROWTH', source: 'roadmap' });
  });

  it('is in the project export', async () => {
    const bundle = await createExportService({ uow: h.uow, clock: h.clock }).projectExport(owner, projectId);
    expect(JSON.stringify(bundle)).toContain('"registration":"NOT_REGISTERED"');
  });
});
