import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createBusinessService,
  firstDue,
  nextDue,
  startOfDay,
  createNotificationService,
  MILESTONE_VERIFICATION_DECIDED,
  createRoadmapService,
  ROADMAP_SUGGESTIONS_REQUESTED,
  statesFiguresOrDeadlines,
  touchesLegalOrTax,
  type Actor,
  type BusinessAdvice,
  type BusinessAdvisor,
  type BusinessContext,
} from '../src';
import { startHarness, type Harness } from './harness';

let h: Harness;
let owner: Actor;
const id = (a: Actor) => (a as { userId: string }).userId;
const roadmaps = () => createRoadmapService({ uow: h.uow, clock: h.clock });
/** An advisor that returns what the test gives it, and remembers what it was asked. */
function fake(advice: BusinessAdvice | Error) {
  const seen: BusinessContext[] = [];
  const advisor: BusinessAdvisor = {
    advise: async (input) => {
      seen.push(input);
      if (advice instanceof Error) throw advice;
      return advice;
    },
  };
  return { seen, service: createBusinessService({ uow: h.uow, clock: h.clock, advisor }) };
}
const entry = (key: string, over: object = {}) =>
  h.prisma.playbookEntry.create({
    data: {
      key,
      stage: 'IDEA',
      area: 'CUSTOMERS',
      title: `Milestone ${key}`,
      why: 'Because.',
      doneWhen: 'When it is done.',
      suggestedTasks: ['Playbook task'],
      status: 'PUBLISHED',
      ...over,
    },
  });
const project = async (slug: string, over: object = {}) =>
  (
    await h.prisma.project.create({
      data: {
        slug,
        name: slug,
        state: 'APPROVED',
        ownerUserId: id(owner),
        members: { create: { userId: id(owner), role: 'OWNER' } },
        ...over,
      },
    })
  ).id;
const milestones = async (projectId: string) =>
  (await roadmaps().list(owner, projectId)).roadmaps.flatMap((r) => r.milestones);
const queued = (roadmapId: string) =>
  h.prisma.outboxEvent.count({ where: { type: ROADMAP_SUGGESTIONS_REQUESTED, aggregateId: roadmapId } });

beforeAll(async () => {
  h = await startHarness();
  owner = await h.user('biz-owner@example.org');
  await entry('talk');
  await entry('numbers', { area: 'MONEY' });
  await entry('register', {
    area: 'LEGAL',
    countries: ['SL'],
    reviewedBy: 'A. Lawyer',
    sourceUrl: 'https://example.org/act',
    recheckAt: new Date(h.clock.now().getTime() + 90 * 864e5),
  });
});
afterAll(() => h?.stop());

describe('business agent', () => {
  it('gives an approved company a roadmap for its stage, with the playbook suggestions, and queues the agent', async () => {
    const projectId = await project('biz-start', { maturity: 'IDEA' });
    const { service } = fake({ fits: [], ideas: [] });
    expect(await service.startForProject(projectId)).toEqual({ started: true, stage: 'IDEA' });
    expect(await service.startForProject(projectId)).toEqual({ started: false });
    const { roadmaps: list } = await roadmaps().list(owner, projectId);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ stage: 'IDEA', status: 'CURRENT' });
    expect(list[0]!.milestones.map((m) => m.playbookEntry?.key).sort()).toEqual(['numbers', 'talk']);
    expect(await queued(list[0]!.id)).toBe(1);
  });

  it('adds why a suggestion fits and tasks worded for the company, and marks its own ideas as its own', async () => {
    const projectId = await project('biz-fit', {
      companyProfile: { create: { country: 'SL', path: 'SALES' } },
    });
    const { id: roadmapId } = await roadmaps().create(owner, projectId, { stage: 'IDEA', title: 'Idea' });
    const { service, seen } = fake({
      fits: [
        {
          entryKey: 'talk',
          reason: 'Market traders can tell you how they restock today.',
          tasks: ['Visit three markets'],
        },
      ],
      ideas: [
        {
          title: 'Ride along on a delivery',
          why: 'Seeing a delivery shows where time is lost.',
          area: 'PRODUCT',
          tasks: ['Ask a trader'],
        },
      ],
    });
    expect(await service.advise(roadmapId)).toEqual({ annotated: 1, ideas: 1 });
    // The legal entry is proposed by the playbook but never handed to the agent to reword.
    expect(seen[0]!.entries.map((e) => e.key).sort()).toEqual(['numbers', 'talk']);
    expect(seen[0]!.company).toMatchObject({ country: 'SL', path: 'SALES', stage: 'IDEA' });

    const got = await milestones(projectId);
    const talk = got.find((m) => m.playbookEntry?.key === 'talk')!;
    expect(talk).toMatchObject({
      title: 'Milestone talk',
      source: 'PLAYBOOK',
      suggestionReason: 'Market traders can tell you how they restock today.',
      suggestedTasks: ['Visit three markets'],
    });
    const idea = got.find((m) => m.title === 'Ride along on a delivery')!;
    expect(idea).toMatchObject({ source: 'AGENT', state: 'PROPOSED', playbookEntry: null });

    // Accepting uses the tasks the founder was shown.
    await roadmaps().transitionMilestone(owner, talk.id, 'PLANNED');
    expect(
      (await h.prisma.task.findMany({ where: { roadmapMilestoneId: talk.id } })).map((t) => t.title),
    ).toEqual(['Visit three markets']);
  });

  it('drops anything with legal or tax steps, figures, deadlines or promises of funding', async () => {
    const projectId = await project('biz-unsafe');
    const { id: roadmapId } = await roadmaps().create(owner, projectId, { stage: 'IDEA', title: 'Idea' });
    const { service } = fake({
      fits: [
        { entryKey: 'talk', reason: 'Registration costs 500 SLE so budget for it.', tasks: [] },
        { entryKey: 'numbers', reason: 'Your margins decide your price.', tasks: ['File your GST return'] },
        { entryKey: 'unknown-key', reason: 'This entry was never proposed.', tasks: [] },
      ],
      ideas: [
        { title: 'Register the company', why: 'A company can sign contracts.', area: 'BUSINESS', tasks: [] },
        {
          title: 'Apply to the fund',
          why: 'You will get funding from this grant.',
          area: 'MONEY',
          tasks: [],
        },
        { title: 'Set a price', why: 'Charge 10% more than the market.', area: 'MONEY', tasks: [] },
        { title: 'A legal idea', why: 'Sneaks past the schema.', area: 'LEGAL', tasks: [] },
      ],
    });
    expect(await service.advise(roadmapId)).toEqual({ annotated: 0, ideas: 0 });
    const got = await milestones(projectId);
    expect(got.every((m) => m.suggestionReason === null && m.source === 'PLAYBOOK')).toBe(true);
    expect(statesFiguresOrDeadlines('Pay within 30 days')).toBe(true);
    expect(statesFiguresOrDeadlines('Talk to 15 people')).toBe(false);
    expect(touchesLegalOrTax('Get a business licence')).toBe(true);
  });

  it('leaves suggestions the founder has decided on or edited alone, and never repeats an idea', async () => {
    const projectId = await project('biz-touched');
    const { id: roadmapId } = await roadmaps().create(owner, projectId, { stage: 'IDEA', title: 'Idea' });
    const [talk, numbers] = (await milestones(projectId)).sort((a, b) => b.title.localeCompare(a.title));
    await roadmaps().updateMilestone(owner, talk!.id, talk!.revision, { title: 'Our own wording' });
    await roadmaps().transitionMilestone(owner, numbers!.id, 'DISMISSED', 'Not now');
    const advice = {
      fits: [
        { entryKey: 'talk', reason: 'A note that should not be stored.', tasks: [] },
        { entryKey: 'numbers', reason: 'Another note that should not be stored.', tasks: [] },
      ],
      ideas: [
        { title: 'Keep a customer list', why: 'So you know who to call back.', area: 'CUSTOMERS', tasks: [] },
      ],
    };
    const { service, seen } = fake(advice);
    expect(await service.advise(roadmapId)).toEqual({ annotated: 0, ideas: 1 });
    expect(seen[0]!.entries).toEqual([]);
    expect(seen[0]!.existing.map((m) => m.state).sort()).toEqual(['DISMISSED', 'PROPOSED']);

    const idea = (await milestones(projectId)).find((m) => m.source === 'AGENT')!;
    await roadmaps().transitionMilestone(owner, idea.id, 'DISMISSED');
    expect(await fake(advice).service.advise(roadmapId)).toEqual({ annotated: 0, ideas: 0 });
  });

  it('changes nothing when the agent is off or fails: the playbook suggestions stay', async () => {
    const projectId = await project('biz-off');
    const { id: roadmapId } = await roadmaps().create(owner, projectId, { stage: 'IDEA', title: 'Idea' });
    expect(await fake(new Error('agent "business-roadmap" is turned off')).service.advise(roadmapId)).toEqual(
      {
        annotated: 0,
        ideas: 0,
      },
    );
    expect(await createBusinessService({ uow: h.uow, clock: h.clock }).advise(roadmapId)).toEqual({
      annotated: 0,
      ideas: 0,
    });
    expect((await milestones(projectId)).map((m) => m.playbookEntry?.key).sort()).toEqual([
      'numbers',
      'talk',
    ]);
  });

  it('runs on a stage change and when the founder asks, at most once an hour, and says when legal guidance is missing', async () => {
    const projectId = await project('biz-ask', { companyProfile: { create: { country: 'GH' } } });
    const first = await roadmaps().create(owner, projectId, { stage: 'MVP', title: 'MVP' });
    const second = await roadmaps().create(owner, projectId, { stage: 'IDEA', title: 'Idea' });
    expect(await queued(second.id)).toBe(1);
    await roadmaps().activate(owner, second.id);
    expect(await queued(second.id)).toBe(2);
    expect(await roadmaps().requestSuggestions(owner, second.id)).toEqual({ suggested: 0, queued: true });
    expect(await roadmaps().requestSuggestions(owner, second.id)).toEqual({ suggested: 0, queued: false });
    expect(await queued(first.id)).toBe(1);

    expect((await roadmaps().list(owner, projectId)).legalGuidance).toBe(false);
    const sl = await project('biz-sl', { companyProfile: { create: { country: 'SL' } } });
    expect((await roadmaps().list(owner, sl)).legalGuidance).toBe(true);
  });
});

describe('milestone verification (#191)', () => {
  it('founder sends evidence, a reviewer verifies, and any later change puts it back to self-reported', async () => {
    const admin = await h.user('verify-admin@example.org', ['ADMIN']);
    const elevated = { ...admin, elevatedUntil: new Date(h.clock.now().getTime() + 600_000) } as Actor;
    const projectId = await project('verify-me');
    const svc = roadmaps();
    const { id: roadmapId } = await svc.create(owner, projectId, { stage: 'MVP', title: 'MVP' });
    const { id } = await svc.addMilestone(owner, roadmapId, {
      title: 'Ten paying customers',
      area: 'PRODUCT',
      completion: 'METRIC',
      metricLabel: 'customers',
      metricTarget: 10,
      metricCurrent: 10,
    } as never);
    const state = async () =>
      (await h.prisma.roadmapMilestone.findUniqueOrThrow({ where: { id } })).verification;

    await expect(svc.requestVerification(owner, id, { evidenceNote: 'x' })).rejects.toMatchObject({
      code: 'roadmap.milestone_not_done',
    });
    await svc.transitionMilestone(owner, id, 'DONE');
    await expect(svc.requestVerification(owner, id, {})).rejects.toMatchObject({
      code: 'roadmap.evidence_required',
    });
    await svc.requestVerification(owner, id, { evidenceUrl: 'https://example.org/sheet' });
    expect(await state()).toBe('REQUESTED');

    // Only an elevated admin reviews; asking for more needs a reason.
    await expect(svc.verificationQueue(owner)).rejects.toBeTruthy();
    await expect(svc.decideVerification(owner, id, 'VERIFIED', undefined)).rejects.toBeTruthy();
    expect((await svc.verificationQueue(elevated)).map((m) => m.id)).toContain(id);
    await expect(svc.decideVerification(elevated, id, 'CHANGES_REQUESTED', ' ')).rejects.toMatchObject({
      code: 'roadmap.verification_reason_required',
    });
    await svc.decideVerification(elevated, id, 'CHANGES_REQUESTED', 'The sheet is empty.');
    expect(await state()).toBe('CHANGES_REQUESTED');
    // The team hears about it in the inbox (and by email, per their settings).
    const event = await h.prisma.outboxEvent.findFirstOrThrow({
      where: { type: MILESTONE_VERIFICATION_DECIDED, aggregateId: id },
    });
    const notes = createNotificationService({
      uow: h.uow,
      email: h.email,
      clock: h.clock,
      appUrl: 'https://pipeline.test',
    });
    await notes.handle(event.type, id, event.payload as never);
    expect(
      await h.prisma.notification.findFirst({
        where: { recipientUserId: (owner as { userId: string }).userId, type: 'milestone.verification' },
      }),
    ).toMatchObject({
      title: 'Raydr needs more to verify a verify-me milestone: Ten paying customers',
      body: 'Reason: The sheet is empty.',
    });

    h.advance(60_000);
    await svc.requestVerification(owner, id, { evidenceNote: 'Filled in now.' });
    await svc.decideVerification(elevated, id, 'VERIFIED', undefined);
    expect(await state()).toBe('VERIFIED');
    expect(await svc.publicDone('verify-me')).toMatchObject([
      { title: 'Ten paying customers', verification: 'VERIFIED' },
    ]);
    await expect(svc.decideVerification(elevated, id, 'VERIFIED', undefined)).rejects.toMatchObject({
      code: 'roadmap.verification_not_waiting',
    });

    // The number changes: the reviewer never saw this version.
    const m = await h.prisma.roadmapMilestone.findUniqueOrThrow({ where: { id } });
    await svc.updateMilestone(owner, id, m.revision, { metricCurrent: 12 });
    expect(await h.prisma.roadmapMilestone.findUniqueOrThrow({ where: { id } })).toMatchObject({
      verification: 'NONE',
      verifiedAt: null,
    });
  });

  it('private finished milestones are not shown in public', async () => {
    const projectId = await project('verify-private');
    const svc = roadmaps();
    const { id: roadmapId } = await svc.create(owner, projectId, { stage: 'MVP', title: 'MVP' });
    const { id } = await svc.addMilestone(owner, roadmapId, {
      title: 'Open a bank account',
      area: 'MONEY',
      completion: 'DOCUMENT',
      evidenceUrl: 'https://example.org/doc',
    } as never);
    await svc.transitionMilestone(owner, id, 'DONE');
    expect(await svc.publicDone('verify-private')).toEqual([]);
  });
});

describe('recurring milestones and reminders (#193)', () => {
  const day = (s: string) => new Date(`${s}T00:00:00Z`);

  it('works out due dates', () => {
    expect(nextDue(day('2027-01-31'), 'MONTHLY')).toEqual(day('2027-02-28'));
    expect(nextDue(day('2027-11-15'), 'QUARTERLY')).toEqual(day('2028-02-15'));
    expect(nextDue(day('2027-03-01'), 'YEARLY')).toEqual(day('2028-03-01'));
    expect(firstDue('MONTHLY', 15, null, day('2027-01-15'))).toEqual(day('2027-01-15'));
    expect(firstDue('MONTHLY', 15, null, day('2027-01-16'))).toEqual(day('2027-02-15'));
    expect(firstDue('YEARLY', 31 - 3, 3, day('2027-06-01'))).toEqual(day('2028-03-28'));
    expect(firstDue('QUARTERLY', 10, 2, day('2027-06-01'))).toEqual(day('2027-08-10'));
  });

  it('a playbook entry brings its due date; finishing a repeating milestone adds the next one once', async () => {
    await entry('monthly-books', { stage: 'GROWTH', area: 'MONEY', repeatEvery: 'MONTHLY', dueDay: 15 });
    const projectId = await project('repeat-me');
    const svc = roadmaps();
    await svc.create(owner, projectId, { stage: 'GROWTH', title: 'Growth' });
    const first = (await milestones(projectId)).find((m) => m.playbookEntry?.key === 'monthly-books')!;
    expect(first).toMatchObject({ repeatEvery: 'MONTHLY', state: 'PROPOSED' });
    expect(first.dueDate).toEqual(firstDue('MONTHLY', 15, null, h.clock.now()));

    await svc.transitionMilestone(owner, first.id, 'PLANNED'); // adds "Playbook task"
    const task = await h.prisma.task.findFirstOrThrow({ where: { roadmapMilestoneId: first.id } });
    await h.prisma.task.update({ where: { id: task.id }, data: { state: 'ACCEPTED' } });
    await svc.transitionMilestone(owner, first.id, 'DONE');
    const same = async () => (await milestones(projectId)).filter((m) => m.title === first.title);
    const next = (await same()).find((m) => m.state === 'PLANNED')!;
    expect(next.dueDate).toEqual(nextDue(first.dueDate!, 'MONTHLY'));
    expect(next).toMatchObject({ repeatEvery: 'MONTHLY', isPrivate: true });
    expect(next.tasks.map((t) => t.title)).toEqual(['Playbook task']);

    // Reopening and finishing again doesn't add a second copy.
    await svc.transitionMilestone(owner, first.id, 'PLANNED');
    await svc.transitionMilestone(owner, first.id, 'DONE');
    expect(await same()).toHaveLength(2);
  });

  it('reminds a week before, the day before and once when missed, however often it runs', async () => {
    const projectId = await project('remind-me');
    const svc = roadmaps();
    const { id: roadmapId } = await svc.create(owner, projectId, { stage: 'MATURITY', title: 'Running' });
    const due = new Date(startOfDay(h.clock.now()).getTime() + 6 * 86400_000);
    await svc.addMilestone(owner, roadmapId, {
      title: 'File the yearly return',
      area: 'LEGAL',
      dueDate: due,
    } as never);
    const notes = createNotificationService({
      uow: h.uow,
      email: h.email,
      clock: h.clock,
      appUrl: 'https://pipeline.test',
    });
    const titles = async () =>
      (
        await h.prisma.notification.findMany({
          where: { type: 'milestone.due', title: { contains: 'File the yearly return' } },
          orderBy: { createdAt: 'asc' },
        })
      ).map((n) => n.title);
    await notes.remindDue();
    await notes.remindDue();
    expect(await titles()).toEqual(['Due in 6 days: File the yearly return (remind-me)']);
    h.advance(5 * 86400_000);
    await notes.remindDue();
    h.advance(2 * 86400_000);
    await notes.remindDue();
    await notes.remindDue();
    expect(await titles()).toEqual([
      'Due in 6 days: File the yearly return (remind-me)',
      'Due tomorrow: File the yearly return (remind-me)',
      'Overdue: File the yearly return (remind-me)',
    ]);
  });
});
