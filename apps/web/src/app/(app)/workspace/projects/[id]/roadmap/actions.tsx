'use client';

import { CircleAlert, LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';

/** Maintainer actions per state (the server enforces the state machine). */
const ACTIONS: Record<string, { to: string; key: string; variant?: 'outline' | 'ghost' }[]> = {
  PROPOSED: [
    // Same weight as the others: suggestions are the owner's call, not a default to click through.
    { to: 'OPEN', key: 'accept', variant: 'outline' },
    { to: 'DEFERRED', key: 'defer', variant: 'outline' },
    { to: 'CLOSED', key: 'reject', variant: 'ghost' },
  ],
  OPEN: [
    { to: 'IN_PROGRESS', key: 'start', variant: 'outline' },
    { to: 'DEFERRED', key: 'defer', variant: 'outline' },
    { to: 'CLOSED', key: 'close', variant: 'ghost' },
  ],
  ASSIGNED: [{ to: 'IN_PROGRESS', key: 'start', variant: 'outline' }],
  IN_PROGRESS: [{ to: 'IN_REVIEW', key: 'review', variant: 'outline' }],
  // Accepting work goes through <AcceptWork> (it records the contribution type).
  IN_REVIEW: [{ to: 'CHANGES_REQUESTED', key: 'requestChanges', variant: 'outline' }],
  CHANGES_REQUESTED: [{ to: 'IN_REVIEW', key: 'review', variant: 'outline' }],
  DEFERRED: [{ to: 'OPEN', key: 'reopen', variant: 'outline' }],
  CLOSED: [{ to: 'OPEN', key: 'reopen', variant: 'outline' }],
  ACCEPTED: [],
};

/** The page's polite live region: a moved card unmounts with its button, so the result is announced here. */
export const LIVE_REGION_ID = 'roadmap-live';
const announce = (text: string) => {
  const el = document.getElementById(LIVE_REGION_ID);
  if (el) el.textContent = text;
};

export function TaskActions({
  taskId,
  taskTitle,
  state,
  publishing = false,
  show,
}: {
  /** The row shows the one action that moves the task on; the others sit behind "Details". */
  show?: 'first' | 'rest';
  taskId: string;
  taskTitle: string;
  state: string;
  /** Owner opted in to GitHub issues: adding a proposal to the roadmap also publishes it. */
  publishing?: boolean;
}) {
  const t = useTranslations('Roadmap');
  const { run, busy, error } = useAction();
  const all = ACTIONS[state] ?? [];
  const list = show === 'first' ? all.slice(0, 1) : show === 'rest' ? all.slice(1) : all;
  if (!list.length) return null;
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex flex-wrap gap-1">
        {list.map((a) => {
          const key = a.key === 'accept' && publishing ? 'acceptPublish' : a.key;
          return (
            <Button
              key={a.to}
              size="sm"
              variant={a.variant ?? 'default'}
              aria-label={`${t(`actions.${key}`)}: ${taskTitle}`}
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await api(`/api/v1/tasks/${taskId}/transition`, { method: 'POST', body: { to: a.to } });
                  announce(t('moved', { title: taskTitle, state: t(`states.${a.to}`) }));
                })
              }
            >
              {t(`actions.${key}`)}
            </Button>
          );
        })}
      </div>
      <FormError code={error} />
    </div>
  );
}

export function NewTask({
  projectId,
  rules,
  milestoneId,
}: {
  projectId: string;
  rules: { id: string; label: string }[];
  /** Set to add the task under a roadmap milestone; it starts as private as the milestone. */
  milestoneId?: string;
}) {
  const t = useTranslations('Roadmap');
  const id = useId();
  const { run, busy, error } = useAction();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ruleId, setRuleId] = useState('');
  if (!open)
    return (
      <Button variant="outline" size={milestoneId ? 'sm' : undefined} onClick={() => setOpen(true)}>
        {t('newTask')}
      </Button>
    );
  return (
    <form
      className="w-full max-w-xl space-y-3 rounded-card border border-border bg-card p-5 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        void run(
          async () => {
            await api(`/api/v1/projects/${projectId}/tasks`, {
              method: 'POST',
              body: { title, description, ruleIds: ruleId ? [ruleId] : [], roadmapMilestoneId: milestoneId },
            });
            setOpen(false);
            setTitle('');
            setDescription('');
          },
          { refresh: true },
        );
      }}
    >
      <label htmlFor={`${id}-t`} className="block font-medium">
        {t('taskTitle')}
      </label>
      <input
        id={`${id}-t`}
        required
        minLength={3}
        maxLength={140}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="field w-full"
      />
      <label htmlFor={`${id}-d`} className="block font-medium">
        {t('taskDescription')}
      </label>
      <textarea
        id={`${id}-d`}
        rows={3}
        maxLength={4000}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="field w-full"
      />
      <label htmlFor={`${id}-r`} className="block font-medium">
        {t('linkedRule')}
      </label>
      <select
        id={`${id}-r`}
        value={ruleId}
        onChange={(e) => setRuleId(e.target.value)}
        className="field w-full"
      >
        <option value="">{t('none')}</option>
        {rules.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </select>
      <FormError code={error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {t('create')}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          {t('cancel')}
        </Button>
      </div>
    </form>
  );
}

export type PublishState =
  | { kind: 'pending' }
  | { kind: 'blocked'; reason: 'no_healthy_repository' | 'issues_permission' }
  | { kind: 'stalled' }
  | { kind: 'idle' };

/** Where a task stands on its way to GitHub, with the one action that moves it on. */
export function PublishIssue({ taskId, status }: { taskId: string; status: PublishState }) {
  const t = useTranslations('Roadmap');
  const { run, busy, error } = useAction();
  if (status.kind === 'pending')
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <LoaderCircle aria-hidden className="size-3.5 motion-safe:animate-spin" />
        {t('publishing')}
      </span>
    );
  const note =
    status.kind === 'blocked'
      ? t(`publishBlocked.${status.reason}`)
      : status.kind === 'stalled'
        ? t('publishStalled')
        : null;
  return (
    <span className="flex max-w-64 flex-col items-start gap-1 sm:items-end sm:text-right">
      {note && (
        <span
          className="inline-flex items-start gap-1 text-xs text-destructive"
          id={`publish-note-${taskId}`}
        >
          <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
          {note}
        </span>
      )}
      <Button
        size="xs"
        variant="outline"
        disabled={busy}
        aria-describedby={note ? `publish-note-${taskId}` : undefined}
        onClick={() =>
          run(async () => {
            await api(`/api/v1/tasks/${taskId}/publish-issue`, { method: 'POST' });
            announce(t('publishing'));
          })
        }
      >
        {note ? t('publishRetry') : t('publishIssue')}
      </Button>
      <FormError code={error} />
    </span>
  );
}

/** While any issue is being created, refresh the page every few seconds so the link appears on its own. */
export function RefreshWhilePublishing({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const started = Date.now();
    const i = setInterval(() => {
      // shortcut: gives up after two minutes; a slower worker shows "still not on GitHub" on the next visit.
      if (Date.now() - started > 120_000) clearInterval(i);
      else router.refresh();
    }, 4000);
    return () => clearInterval(i);
  }, [active, router]);
  return null;
}

/** Owner opt-in to publishing tasks as GitHub issues (the app must also have issues: write). */
export function IssuePublishing({ projectId, enabled }: { projectId: string; enabled: boolean }) {
  const t = useTranslations('Roadmap');
  const { run, busy, error } = useAction();
  return (
    <div className="max-w-sm space-y-1 text-sm">
      <label className="flex items-center gap-2 font-medium">
        <input
          type="checkbox"
          checked={enabled}
          disabled={busy}
          onChange={(e) =>
            run(() =>
              api(`/api/v1/projects/${projectId}/settings/issue-publishing`, {
                method: 'PUT',
                body: { enabled: e.target.checked },
              }),
            )
          }
        />
        {t('issuePublishing')}
      </label>
      <p className="text-xs text-muted-foreground">{t('issuePublishingHelp')}</p>
      <FormError code={error} />
    </div>
  );
}
