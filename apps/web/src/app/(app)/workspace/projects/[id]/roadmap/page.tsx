import { CURRENT_STANDARD } from '@pipeline/dpg-standard';
import { DomainError } from '@pipeline/domain';
import { TaskListQuery } from '@pipeline/contracts';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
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
/** The stages an owner thinks in; each groups the task states the page lists below. */
const STAGES = [
  { key: 'decide', states: ['PROPOSED'] },
  { key: 'roadmap', states: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'IN_REVIEW', 'CHANGES_REQUESTED'] },
  { key: 'finished', states: ['ACCEPTED', 'DEFERRED', 'CLOSED'] },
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
  const parsed = TaskListQuery.safeParse(await searchParams);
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
  const [publishing, repos] = await Promise.all([
    s.tasks.issuePublishing(actor, id),
    s.github.listRepositories(actor, id).catch(() => []),
  ]);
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
  const count = (state: string) => tasks.filter((x) => x.state === state).length;

  return (
    <div className="space-y-8">
      <header data-project-tour="roadmap-intro" className="space-y-1">
        <h2 className="text-xl font-medium">{t('title')}</h2>
        <p className="max-w-[70ch] text-sm text-muted-foreground">{t('help')}</p>
      </header>
      <p id={LIVE_REGION_ID} role="status" className="sr-only" />
      <RefreshWhilePublishing active={anyPending} />

      {tasks.length > 0 && (
        // One strip, three stages: what waits on the owner, what is in play, what is done.
        <nav data-project-tour="roadmap-stages" aria-label={t('stagesLabel')}>
          <ol className="grid divide-y divide-border rounded-card border border-border bg-card text-sm sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {STAGES.map((stage) => {
              const total = stage.states.reduce((n, st) => n + count(st), 0);
              return (
                <li key={stage.key} className="space-y-2 p-4">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">{t(`stages.${stage.key}`)}</span>
                    <span className="font-heading text-lg tabular-nums" data-num>
                      {total}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">{t(`stagesHelp.${stage.key}`)}</p>
                  <ul className="flex flex-wrap gap-x-3 gap-y-1">
                    {stage.states.map((st) =>
                      count(st) ? (
                        <li key={st}>
                          <a
                            href={`#col-${st}`}
                            className="underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
                          >
                            {t(`states.${st}`)} <span className="tabular-nums">{count(st)}</span>
                          </a>
                        </li>
                      ) : (
                        <li key={st} className="text-muted-foreground">
                          {t(`states.${st}`)} <span className="tabular-nums">0</span>
                        </li>
                      ),
                    )}
                  </ul>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      <form
        data-project-tour="roadmap-tasks"
        className="grid grid-cols-2 items-end gap-3 text-sm sm:flex sm:flex-wrap"
        role="search"
        aria-label={t('filters')}
      >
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

      {tasks.length === 0 ? (
        <EmptyState seed={17} title={t('emptyTitle')} body={t('empty')} />
      ) : (
        COLUMNS.filter((c) => tasks.some((x) => x.state === c)).map((col) => (
          <section key={col} aria-labelledby={`col-${col}`} className="scroll-mt-24 space-y-3">
            <div>
              <h3 id={`col-${col}`} className="text-lg font-medium">
                {t(`states.${col}`)}{' '}
                <span className="text-muted-foreground tabular-nums">({count(col)})</span>
              </h3>
              <p className="text-xs text-muted-foreground">{t(`stateHelp.${col}`)}</p>
            </div>
            <ul className="divide-y divide-border rounded-card border border-border bg-card">
              {tasks
                .filter((x) => x.state === col)
                .map((task) => {
                  const g = (task.guidance ?? {}) as Guidance;
                  return (
                    <li key={task.id} className="p-4 text-sm">
                      <div className="grid gap-x-6 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto]">
                        <div className="min-w-0 space-y-2">
                          <h4 className="font-sans text-base font-medium">{task.title}</h4>
                          <div className="flex flex-wrap gap-1">
                            {task.source === 'AI' && (
                              <Badge className="bg-accent font-medium text-foreground">
                                {t('aiSuggested')}
                              </Badge>
                            )}
                            <Badge variant="outline">
                              {t('priorityBadge', { p: t(`priorities.${task.priority}`) })}
                            </Badge>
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
                            {task.complexity && (
                              <Badge variant="outline">{t('complexity', { n: task.complexity })}</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-start gap-1 sm:items-end">
                          {canManage && task.state === 'IN_REVIEW' && <AcceptWork taskId={task.id} />}
                          {canManage && (
                            <TaskActions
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
                            publishState(task) && (
                              <PublishIssue taskId={task.id} status={publishState(task)!} />
                            )
                          )}
                        </div>
                      </div>
                      {canManage && (byTask.get(task.id)?.length ?? 0) > 0 && (
                        <Requests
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
                      {(task.description || g.proposedChange) && (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                            {t('guidance')}
                          </summary>
                          <div className="mt-2 space-y-2">
                            {task.description && <p className="whitespace-pre-wrap">{task.description}</p>}
                            {g.why && (
                              <p>
                                <span className="font-medium">{t('why')}</span> {g.why}{' '}
                                {g.requirementRef && (
                                  <a
                                    href={g.requirementRef}
                                    className="underline"
                                    target="_blank"
                                    rel="noreferrer"
                                  >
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
                        </details>
                      )}
                    </li>
                  );
                })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
