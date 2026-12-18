import { CURRENT_STANDARD } from '@pipeline/dpg-standard';
import { DomainError } from '@pipeline/domain';
import { ROADMAP_STAGES, TaskListQuery } from '@pipeline/contracts';
import { ChevronRight, Circle, CircleCheck, CircleDot, Lock } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getFormatter, getMessages, getTranslations } from 'next-intl/server';
import { requireUser } from '@/server/actor';
import { getContainer } from '@/server/container';
import {
  IssuePublishing,
  LIVE_REGION_ID,
  NewTask,
  PublishIssue,
  RefreshWhilePublishing,
  TaskActions,
  type PublishState,
} from './actions';
import {
  AskSuggestions,
  AskVerification,
  CreateRoadmap,
  MilestoneActions,
  MilestoneForm,
  MoveStage,
} from './milestones';
import { AcceptWork, Corrections, Requests } from './team';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';

const Badge = ({
  children,
  className = '',
}: {
  children: React.ReactNode;
  variant?: string;
  className?: string;
}) => (
  <span
    className={`rounded-control border border-border px-1.5 py-0.5 text-xs text-muted-foreground ${className}`}
  >
    {children}
  </span>
);

const COLUMNS = [
  'PROPOSED',
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'IN_REVIEW',
  'CHANGES_REQUESTED',
  'DEFERRED',
  'ACCEPTED',
  'CLOSED',
] as const;
const PUBLISHABLE = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'IN_REVIEW', 'CHANGES_REQUESTED'];
// A request older than this without an issue or a block most likely failed in the worker: offer a retry.
const STALLED_AFTER_MS = 10 * 60_000;

type Guidance = {
  why?: string;
  requirementRef?: string;
  proposedChange?: string;
  affectedFiles?: string[];
  acceptanceCriteria?: string[];
  evidenceNeeded?: string[];
};

export default async function RoadmapPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const actor = await requireUser(`/workspace/projects/${id}/roadmap`);
  const query = await searchParams;
  const parsed = TaskListQuery.safeParse(query);
  const filter = parsed.success ? parsed.data : {};
  const t = await getTranslations('Roadmap');
  let data;
  try {
    data = await getContainer().services.tasks.list(actor, id, filter);
  } catch (e) {
    if (e instanceof DomainError && e.code === 'project.not_found') notFound();
    throw e;
  }
  const { tasks, canManage } = data;
  const s = getContainer().services;
  const [publishing, repos, plan, company, messages] = await Promise.all([
    s.tasks.issuePublishing(actor, id),
    s.github.listRepositories(actor, id).catch(() => []),
    s.roadmaps.list(actor, id),
    s.companyProfile.get(actor, id).catch(() => null),
    getMessages().then((m) => m.RoadmapPlan as Record<string, unknown>),
  ]);
  const tp = await getTranslations('RoadmapPlan');
  const tc = await getTranslations('Company');
  const format = await getFormatter();
  // The path: one roadmap per stage. The page opens on the current stage; ?stage= looks at another.
  const current = plan.roadmaps.find((r) => r.status === 'CURRENT');
  const stage =
    ROADMAP_STAGES.find((x) => x === query.stage) ?? current?.stage ?? company?.stage?.stage ?? 'IDEA';
  const shown =
    plan.roadmaps.find((r) => r.stage === stage && r.status === 'CURRENT') ??
    plan.roadmaps.find((r) => r.stage === stage);
  const inState = (state: string) => (shown?.milestones ?? []).filter((m) => m.state === state);
  const unfinished = (current?.milestones ?? []).filter(
    (m) => m.state === 'PLANNED' || m.state === 'PROPOSED',
  ).length;
  const repoById = new Map(repos.map((r) => [r.id, r.fullName]));
  const team = canManage ? await s.contributions.teamView(actor, id) : { assignments: [], corrections: [] };
  const byTask = new Map<string, typeof team.assignments>();
  for (const a of team.assignments) byTask.set(a.taskId, [...(byTask.get(a.taskId) ?? []), a]);
  const skills = [...new Set(tasks.flatMap((x) => x.skills))].sort();
  const rules = CURRENT_STANDARD.rules.map((r) => ({
    id: r.id,
    label: `${r.indicator.replace(/[abc]$/, '')}. ${r.evidence[0]}`,
  }));
  const indicatorName = (ruleId: string) => {
    const n = ruleId.match(/^I(\d)/)?.[1] ?? '';
    return CURRENT_STANDARD.indicators.find((i) => i.id === n)?.name ?? ruleId;
  };
  const now = Date.now();
  const publishState = (task: (typeof tasks)[number]): PublishState | null => {
    if (!canManage || !publishing.enabled || !PUBLISHABLE.includes(task.state)) return null;
    const last = task.events[0];
    if (last?.kind === 'github.publish_requested')
      return now - last.createdAt.getTime() < STALLED_AFTER_MS ? { kind: 'pending' } : { kind: 'stalled' };
    if (last?.kind === 'github.publish_blocked')
      return {
        kind: 'blocked',
        // Older events carry a sentence, not a code: those were all the permission.
        reason: last.note === 'no_healthy_repository' ? 'no_healthy_repository' : 'issues_permission',
      };
    return { kind: 'idle' };
  };
  const anyPending = tasks.some((x) => !x.githubIssueNumber && publishState(x)?.kind === 'pending');
  // Tasks under a milestone show inside it; the rest keep their own lists further down.
  const loose = tasks.filter((x) => !x.roadmapMilestoneId);
  const count = (state: string) => loose.filter((x) => x.state === state).length;
  const privateMark = (
    <Badge className="inline-flex items-center gap-1 text-foreground">
      <Lock aria-hidden className="size-3" />
      {tp('private')}
    </Badge>
  );
  type PlanMilestone = (typeof plan.roadmaps)[number]['milestones'][number];
  /** Progress as the founder reads it: tasks done, the document, or 14 of 20. */
  const progress = (m: PlanMilestone) => {
    if (m.completion === 'DOCUMENT')
      return {
        text: m.evidenceUrl ? tp('progress.document') : tp('progress.documentNeeded'),
        part: m.evidenceUrl ? 1 : 0,
      };
    if (m.completion === 'METRIC') {
      const [now, target] = [m.metricCurrent ?? 0, m.metricTarget ?? 0];
      return {
        text: tp('progress.metric', { current: now, target, label: m.metricLabel ?? '' }),
        part: target ? Math.min(1, now / target) : 0,
      };
    }
    const live = m.tasks.filter((x) => x.state !== 'CLOSED' && x.state !== 'DEFERRED');
    const done = live.filter((x) => x.state === 'ACCEPTED').length;
    return {
      text: live.length ? tp('progress.tasks', { done, total: live.length }) : tp('progress.noTasks'),
      part: live.length ? done / live.length : 0,
    };
  };
  // What the page opens on: a decision that is waiting, else the first milestone still in play.
  const firstPlanned = inState('PLANNED')[0];
  const next = !shown
    ? null
    : inState('PROPOSED').length
      ? {
          href: '#suggestions-h',
          title: tp('next.decide', { n: inState('PROPOSED').length }),
          body: tp('next.decideHelp'),
        }
      : firstPlanned
        ? {
            href: `#m-${firstPlanned.id}`,
            title: firstPlanned.ready
              ? tp('next.markDone', { title: firstPlanned.title })
              : tp('next.work', { title: firstPlanned.title }),
            body: progress(firstPlanned).text,
          }
        : null;
  // A task reads as one step: a state mark, its title and the one action that moves it on. The rest is behind "Details".
  const DONE_STATES = ['ACCEPTED', 'CLOSED'];
  const stateMark = (state: string) =>
    state === 'ACCEPTED' ? (
      <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-signal-text" />
    ) : ['OPEN', 'PROPOSED', 'DEFERRED', 'CLOSED'].includes(state) ? (
      <Circle aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
    ) : (
      <CircleDot aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground" />
    );
  const taskRow = (task: (typeof tasks)[number]) => {
    const g = (task.guidance ?? {}) as Guidance;
    return (
      <li key={task.id} className="py-3 text-sm">
        <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-1 basis-64 items-start gap-2.5">
            {stateMark(task.state)}
            <p className="min-w-0">
              <span
                className={`font-medium ${DONE_STATES.includes(task.state) ? 'text-muted-foreground' : ''}`}
              >
                {task.title}
              </span>{' '}
              <span className="text-xs whitespace-nowrap text-muted-foreground">
                {t(`states.${task.state}`)}
              </span>
            </p>
          </div>
          {canManage && task.state === 'IN_REVIEW' && <AcceptWork taskId={task.id} />}
          {canManage && (
            <TaskActions
              show="first"
              taskId={task.id}
              taskTitle={task.title}
              state={task.state}
              publishing={publishing.enabled}
            />
          )}
        </div>
        {canManage && (byTask.get(task.id)?.length ?? 0) > 0 && (
          <Requests
            privateRepo={repos.find((r) => r.private)?.fullName}
            items={byTask.get(task.id)!.map((a) => ({
              id: a.id,
              status: a.status,
              message: a.message,
              who: a.person.name ?? (a.person.handle ? `@${a.person.handle}` : t('someone')),
              handle: a.person.handle,
              submissionUrl: a.submissionUrl,
            }))}
          />
        )}
        <details className="mt-2 pl-[26px]">
          <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
            {t('details')}
          </summary>
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-1">
              {task.isPrivate && privateMark}
              {task.source === 'AI' && (
                <Badge className="bg-accent font-medium text-foreground">{t('aiSuggested')}</Badge>
              )}
              <Badge variant="outline">{t('priorityBadge', { p: t(`priorities.${task.priority}`) })}</Badge>
              {[...new Set(task.indicators.map((i) => indicatorName(i.ruleId)))].map((name) => (
                <Badge key={name} variant="outline">
                  {name}
                </Badge>
              ))}
              {task.skills.map((s) => (
                <Badge key={s} variant="outline">
                  {s}
                </Badge>
              ))}
              {task.complexity && <Badge variant="outline">{t('complexity', { n: task.complexity })}</Badge>}
            </div>
            <div className="space-y-2">
              {task.description && <p className="whitespace-pre-wrap">{task.description}</p>}
              {g.why && (
                <p>
                  <span className="font-medium">{t('why')}</span> {g.why}{' '}
                  {g.requirementRef && (
                    <a href={g.requirementRef} className="underline" target="_blank" rel="noreferrer">
                      {t('requirement')}
                    </a>
                  )}
                </p>
              )}
              {g.proposedChange && (
                <p>
                  <span className="font-medium">{t('proposedChange')}</span> {g.proposedChange}
                </p>
              )}
              {!!g.affectedFiles?.length && (
                <p>
                  <span className="font-medium">{t('affectedFiles')}</span>{' '}
                  <span className="font-mono text-xs">{g.affectedFiles.join(', ')}</span>
                </p>
              )}
              {!!g.acceptanceCriteria?.length && (
                <div>
                  <p className="font-medium">{t('acceptanceCriteria')}</p>
                  <ul className="list-disc pl-5">
                    {g.acceptanceCriteria.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
              {!!g.evidenceNeeded?.length && (
                <div>
                  <p className="font-medium">{t('evidenceNeeded')}</p>
                  <ul className="list-disc pl-5">
                    {g.evidenceNeeded.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
              {['IN_REVIEW', 'CHANGES_REQUESTED'].includes(task.state) && (
                <p className="text-xs text-muted-foreground">{t('acceptNote')}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {canManage && (
                <TaskActions
                  show="rest"
                  taskId={task.id}
                  taskTitle={task.title}
                  state={task.state}
                  publishing={publishing.enabled}
                />
              )}
              {task.githubIssueNumber &&
              task.githubIssueRepositoryId &&
              repoById.get(task.githubIssueRepositoryId) ? (
                <a
                  className="text-xs underline underline-offset-4"
                  href={`https://github.com/${repoById.get(task.githubIssueRepositoryId)}/issues/${task.githubIssueNumber}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t('issue', {
                    n: task.githubIssueNumber,
                    repo: repoById.get(task.githubIssueRepositoryId)!,
                  })}
                </a>
              ) : (
                publishState(task) && <PublishIssue taskId={task.id} status={publishState(task)!} />
              )}
            </div>
          </div>
        </details>
      </li>
    );
  };
  // Due dates are calendar days (UTC midnight).
  const today = new Date(new Date().toISOString().slice(0, 10)).getTime();
  // A milestone reads as a goal: a display-face title, how far along it is, then its steps indented beneath.
  const milestoneCard = (m: PlanMilestone) => {
    const p = progress(m);
    const own = tasks.filter((x) => x.roadmapMilestoneId === m.id);
    const proposed = m.state === 'PROPOSED';
    const facts = (
      <>
        {m.suggestionReason && m.state !== 'DISMISSED' && (
          <p className="max-w-[65ch] text-sm">
            <span className="font-medium">{tp('fits')}</span>{' '}
            <span className="text-muted-foreground">{m.suggestionReason}</span> <Badge>{tp('aiNote')}</Badge>
          </p>
        )}
        {proposed && m.suggestedTasks.length > 0 && (
          <div className="max-w-[65ch] text-sm">
            <p className="font-medium">{tp('tasksItAdds')}</p>
            <ul className="list-disc pl-5 text-muted-foreground">
              {m.suggestedTasks.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        )}
        {m.playbookEntry && m.state !== 'DISMISSED' && (
          <dl className="max-w-[65ch] space-y-1 text-sm">
            <div>
              <dt className="inline font-medium">{tp('doneWhen')}</dt>{' '}
              <dd className="inline text-muted-foreground">{m.playbookEntry.doneWhen}</dd>
            </div>
            {m.playbookEntry.evidenceNeeded && (
              <div>
                <dt className="inline font-medium">{tp('evidence')}</dt>{' '}
                <dd className="inline text-muted-foreground">{m.playbookEntry.evidenceNeeded}</dd>
              </div>
            )}
            {m.playbookEntry.sourceUrl && (
              <div>
                <dt className="sr-only">{tp('source')}</dt>
                <dd>
                  <a
                    href={m.playbookEntry.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-4"
                  >
                    {tp('source')}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        )}
      </>
    );
    const hasFacts = !!m.suggestionReason || !!m.playbookEntry || (proposed && m.suggestedTasks.length > 0);
    const edit = canManage && m.state !== 'DISMISSED' && (
      <MilestoneForm
        roadmapId={m.roadmapId}
        messages={messages}
        milestone={{ ...m, dueDate: m.dueDate?.toISOString() ?? null }}
      />
    );
    return (
      <li key={m.id} id={`m-${m.id}`} className="scroll-mt-24 space-y-4 py-6 first:pt-0 last:pb-0">
        <div className="space-y-2">
          <h4
            className={`font-heading text-base text-balance ${m.state === 'DISMISSED' ? 'text-muted-foreground' : ''}`}
          >
            {m.title}
          </h4>
          <div className="flex flex-wrap gap-1">
            <Badge>{tp(`areas.${m.area}`)}</Badge>
            {m.isPrivate && privateMark}
            {m.source !== 'FOUNDER' && (
              <Badge className="bg-accent font-medium text-foreground">{tp(`sources.${m.source}`)}</Badge>
            )}
            {m.state === 'DONE' &&
              (m.verification === 'VERIFIED' && m.verifiedAt ? (
                <Badge className="bg-accent font-medium text-foreground">
                  {tp('verified', { date: format.dateTime(m.verifiedAt, { dateStyle: 'medium' }) })}
                </Badge>
              ) : (
                <Badge className="text-foreground">{tp('selfReported')}</Badge>
              ))}
            {m.state === 'DONE' && m.verification === 'REQUESTED' && <Badge>{tp('verifyWaiting')}</Badge>}
            {m.dueDate &&
              m.state !== 'DONE' &&
              // Overdue is a label only: nothing else is held up by it.
              (m.state === 'PLANNED' && m.dueDate.getTime() < today ? (
                <Badge className="border-warn font-medium text-warn">
                  {tp('overdue', { date: format.dateTime(m.dueDate, { dateStyle: 'medium' }) })}
                </Badge>
              ) : (
                <Badge>{tp('due', { date: format.dateTime(m.dueDate, { dateStyle: 'medium' }) })}</Badge>
              ))}
            {m.repeatEvery && m.state !== 'DISMISSED' && <Badge>{tp(`repeats.${m.repeatEvery}`)}</Badge>}
          </div>
          {m.why && <p className="max-w-[65ch] text-sm text-muted-foreground">{m.why}</p>}
          {m.state === 'DONE' && m.verification === 'CHANGES_REQUESTED' && (
            <p className="max-w-[65ch] text-sm">
              <span className="font-medium">{tp('verifyMore')}</span>{' '}
              <span className="text-muted-foreground">{m.verificationReason}</span>
            </p>
          )}
          {m.state === 'DISMISSED' && m.dismissReason && (
            <p className="text-sm text-muted-foreground">
              {tp('dismissedBecause', { reason: m.dismissReason })}
            </p>
          )}
        </div>

        {/* A suggestion is one decision: add it or not. What it involves waits behind a disclosure. */}
        {proposed ? (
          <>
            {canManage && (
              <MilestoneActions
                id={m.id}
                title={m.title}
                state={m.state}
                ready={m.ready}
                messages={messages}
              />
            )}
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                {tp('whatItInvolves')}
              </summary>
              <div className="mt-3 space-y-3">
                <p>{p.text}</p>
                {facts}
                {edit}
              </div>
            </details>
          </>
        ) : (
          <>
            {m.state !== 'DISMISSED' && (
              <div className="max-w-xl space-y-1.5 text-sm">
                <p className="font-medium" data-num>
                  {p.text}
                  {m.completion === 'DOCUMENT' && m.evidenceUrl && (
                    <>
                      {' '}
                      <a
                        href={m.evidenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-normal underline underline-offset-4"
                      >
                        {tp('openDocument')}
                      </a>
                    </>
                  )}
                </p>
                <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-signal" style={{ width: `${Math.round(p.part * 100)}%` }} />
                </div>
                {/* Why there is no "Mark done" yet, in words rather than a greyed-out button. */}
                {m.state === 'PLANNED' && !m.ready && (
                  <p className="text-xs text-muted-foreground">{tp('notReady')}</p>
                )}
              </div>
            )}
            {own.length > 0 && (
              <div className="ml-1.5 border-l border-border pl-4">
                <p className="text-xs text-muted-foreground">{tp('tasksLabel', { n: own.length })}</p>
                <ul className="divide-y divide-border">{own.map(taskRow)}</ul>
              </div>
            )}
            {hasFacts && m.state !== 'DISMISSED' && (
              <details className="text-sm">
                <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                  {tp('whatItInvolves')}
                </summary>
                <div className="mt-3 space-y-3">{facts}</div>
              </details>
            )}
            {canManage && (
              <div className="flex flex-wrap items-start gap-2">
                {/* Ready to finish: "Mark done" leads. Otherwise the next useful thing is adding a task. */}
                <div className={m.state === 'PLANNED' && !m.ready ? 'order-last' : ''}>
                  <MilestoneActions
                    id={m.id}
                    title={m.title}
                    state={m.state}
                    ready={m.ready}
                    messages={messages}
                  />
                </div>
                {m.state === 'PLANNED' && <NewTask projectId={id} rules={rules} milestoneId={m.id} />}
                {edit}
              </div>
            )}
            {canManage &&
              m.state === 'DONE' &&
              (m.verification === 'NONE' || m.verification === 'CHANGES_REQUESTED') && (
                <AskVerification
                  id={m.id}
                  title={m.title}
                  evidenceUrl={m.evidenceUrl}
                  evidenceNote={m.evidenceNote}
                  messages={messages}
                />
              )}
          </>
        )}
      </li>
    );
  };

  const proposals = inState('PROPOSED');
  const todo = loose.filter((x) => !['ACCEPTED', 'CLOSED', 'DEFERRED'].includes(x.state));
  // The product-check tasks stay folded away unless something in them needs the founder now.
  const otherOpen =
    Object.values(filter).some(Boolean) ||
    team.corrections.length > 0 ||
    (shown?.milestones.length ?? 0) === 0 ||
    loose.some((x) => x.state === 'IN_REVIEW' || byTask.has(x.id));

  return (
    <div className="space-y-8 pb-24">
      <header data-project-tour="roadmap-intro" className="space-y-1">
        <h2 className="text-xl font-medium">{t('title')}</h2>
        <p className="max-w-[65ch] text-sm text-muted-foreground">{t('help')}</p>
      </header>
      <p id={LIVE_REGION_ID} role="status" className="sr-only" />
      <RefreshWhilePublishing active={anyPending} />

      <nav data-project-tour="roadmap-stages" aria-label={tp('pathLabel')} className="overflow-x-auto">
        <ol className="flex min-w-max divide-x divide-border rounded-card border border-border bg-card text-sm">
          {ROADMAP_STAGES.map((x, i) => {
            const r =
              plan.roadmaps.find((y) => y.stage === x && y.status === 'CURRENT') ??
              plan.roadmaps.find((y) => y.stage === x);
            return (
              <li key={x} className="flex-1">
                <Link
                  href={`?stage=${x}`}
                  aria-current={r?.status === 'CURRENT' ? 'step' : undefined}
                  className={`block h-full min-w-32 space-y-1 border-b-2 px-3 py-3 hover:bg-accent/50 ${x === stage ? 'border-signal' : 'border-transparent'}`}
                >
                  <span className="block text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="block font-medium">{tc(`stages.${x}`)}</span>
                  <span
                    className={`block text-xs ${r?.status === 'CURRENT' ? 'font-medium text-signal-text' : 'text-muted-foreground'}`}
                  >
                    {r ? tp(`status.${r.status}`) : '\u00a0'}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      <section data-project-tour="roadmap-milestones" aria-labelledby="stage-h" className="space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
          <div className="space-y-1">
            <h3 id="stage-h" className="text-lg font-medium">
              {tc(`stages.${stage}`)}
            </h3>
            <p className="max-w-[70ch] text-sm text-muted-foreground">
              {tp('stageOf', { n: ROADMAP_STAGES.indexOf(stage) + 1, total: ROADMAP_STAGES.length })}{' '}
              {!shown ? tp('notPlanned') : shown.status === 'CURRENT' ? tp('isCurrent') : tp('notCurrent')}
            </p>
          </div>
          {canManage &&
            (!shown ? (
              <CreateRoadmap
                projectId={id}
                stage={stage}
                title={tc(`stages.${stage}`)}
                label={current ? tp('planStage') : tp('start')}
              />
            ) : (
              shown.status !== 'CURRENT' && (
                <MoveStage roadmapId={shown.id} unfinished={unfinished} messages={messages} />
              )
            ))}
        </div>

        {next && shown?.status === 'CURRENT' && proposals.length === 0 && (
          <a
            href={next.href}
            className="block rounded-card border border-signal bg-card p-4 hover:bg-accent/50 sm:p-5"
          >
            <span className="block text-xs text-muted-foreground">{tp('next.label')}</span>
            <span className="mt-1 block font-medium">{next.title}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{next.body}</span>
          </a>
        )}

        {shown && proposals.length > 0 && (
          <section
            aria-labelledby="suggestions-h"
            className="space-y-5 rounded-card border border-signal bg-card p-4 sm:p-6"
          >
            <div className="space-y-1">
              <h4 id="suggestions-h" className="scroll-mt-24 font-sans text-base font-medium">
                {tp('suggestions')}{' '}
                <span className="font-sans text-muted-foreground tabular-nums">({proposals.length})</span>
              </h4>
              <p className="max-w-[65ch] text-sm text-muted-foreground">{tp('suggestionsHelp')}</p>
            </div>
            <ul className="divide-y divide-border">{proposals.slice(0, 3).map(milestoneCard)}</ul>
            {proposals.length > 3 && (
              <details className="border-t border-border pt-4">
                <summary className="cursor-pointer text-sm font-medium hover:underline">
                  {tp('moreSuggestions', { n: proposals.length - 3 })}
                </summary>
                <ul className="mt-6 divide-y divide-border">{proposals.slice(3).map(milestoneCard)}</ul>
              </details>
            )}
          </section>
        )}

        {shown && (
          <section aria-labelledby="milestones-h" className="space-y-5">
            <div className="space-y-1">
              <h4 id="milestones-h" className="font-sans text-base font-medium">
                {tp('milestones')}{' '}
                <span className="font-sans text-muted-foreground tabular-nums">
                  (
                  {tp('doneOf', {
                    done: inState('DONE').length,
                    total: inState('DONE').length + inState('PLANNED').length,
                  })}
                  )
                </span>
              </h4>
              <p className="max-w-[65ch] text-sm text-muted-foreground">{tp('milestonesHelp')}</p>
            </div>
            {inState('PLANNED').length + inState('DONE').length === 0 ? (
              <p className="text-sm text-muted-foreground">{tp('noMilestones')}</p>
            ) : (
              <ul className="divide-y divide-border border-y border-border py-6">
                {[...inState('PLANNED'), ...inState('DONE')].map(milestoneCard)}
              </ul>
            )}
            {canManage && (
              <div className="flex flex-wrap items-start gap-3">
                <MilestoneForm roadmapId={shown.id} messages={messages} />
                <AskSuggestions roadmapId={shown.id} messages={messages} />
              </div>
            )}
            {inState('DISMISSED').length > 0 && (
              <details>
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                  {tp('dismissed', { n: inState('DISMISSED').length })}
                </summary>
                <ul className="mt-4 divide-y divide-border">{inState('DISMISSED').map(milestoneCard)}</ul>
              </details>
            )}
            {!plan.legalGuidance && (
              <p className="max-w-[65ch] text-xs text-muted-foreground">{tp('noLegalGuidance')}</p>
            )}
          </section>
        )}
      </section>

      {/* Tasks from the product checks: a second list, so it stays folded until it is wanted. */}
      <details
        data-project-tour="roadmap-tasks"
        open={otherOpen}
        className="group border-t border-border pt-6"
      >
        <summary className="cursor-pointer list-none space-y-1 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <ChevronRight aria-hidden className="size-4 transition-transform group-open:rotate-90" />
            <span className="font-heading text-base">
              {tp('otherTasks')}{' '}
              <span className="font-sans text-muted-foreground tabular-nums">({todo.length})</span>
            </span>
          </span>
          <span className="block max-w-[65ch] pl-6 text-sm text-muted-foreground">
            {tp('otherTasksHelp')}
          </span>
        </summary>
        <div className="mt-6 space-y-8">
          <form
            className="grid grid-cols-2 items-end gap-3 text-sm sm:flex sm:flex-wrap"
            role="search"
            aria-label={t('filters')}
          >
            {typeof query.stage === 'string' && <input type="hidden" name="stage" value={stage} />}
            <label className="col-span-2 flex flex-col gap-1.5 sm:min-w-64">
              {t('indicator')}
              <select name="indicator" defaultValue={filter.indicator ?? ''} className="field w-full">
                <option value="">{t('any')}</option>
                {CURRENT_STANDARD.indicators.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.id}. {i.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              {t('priority')}
              <select name="priority" defaultValue={filter.priority ?? ''} className="field w-full">
                <option value="">{t('any')}</option>
                {(['HIGH', 'MEDIUM', 'LOW'] as const).map((p) => (
                  <option key={p} value={p}>
                    {t(`priorities.${p}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              {t('skill')}
              <select name="skill" defaultValue={filter.skill ?? ''} className="field w-full">
                <option value="">{t('any')}</option>
                {skills.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit" variant="outline" className="col-span-2 sm:col-auto">
              {t('apply')}
            </Button>
          </form>

          {canManage && (
            <div className="flex flex-wrap items-start gap-x-8 gap-y-4 border-y border-border py-5">
              <NewTask projectId={id} rules={rules} />
              <IssuePublishing projectId={id} enabled={publishing.enabled} />
            </div>
          )}

          {team.corrections.length > 0 && (
            <Corrections
              items={team.corrections.map((c) => ({
                id: c.id,
                kind: c.kind,
                reason: c.reason,
                title: c.contribution.title,
                proposal: c.proposal as { action: string },
              }))}
            />
          )}

          {loose.length === 0 ? (
            <EmptyState seed={17} title={t('emptyTitle')} body={t('empty')} />
          ) : (
            COLUMNS.filter((c) => loose.some((x) => x.state === c)).map((col) => (
              <section key={col} aria-labelledby={`col-${col}`} className="scroll-mt-24 space-y-2">
                <div>
                  <h3 id={`col-${col}`} className="font-sans text-sm font-medium">
                    {t(`states.${col}`)}{' '}
                    <span className="text-muted-foreground tabular-nums">({count(col)})</span>
                  </h3>
                  <p className="text-xs text-muted-foreground">{t(`stateHelp.${col}`)}</p>
                </div>
                <ul className="divide-y divide-border border-y border-border">
                  {loose.filter((x) => x.state === col).map(taskRow)}
                </ul>
              </section>
            ))
          )}
        </div>
      </details>
    </div>
  );
}
