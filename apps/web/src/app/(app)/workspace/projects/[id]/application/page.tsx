import { DomainError } from '@pipeline/domain';
import { notFound } from 'next/navigation';
import { getMessages, getTranslations } from 'next-intl/server';
import { requireUser } from '@/server/actor';
import { getContainer } from '@/server/container';
import { DpgIntent } from '../dpg-intent';
import { QuestionCard, Refresh } from './question';
import { ExternalStatus } from './status';
import { buttonVariants } from '@/components/ui/button';

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireUser(`/workspace/projects/${id}/application`);
  const t = await getTranslations('Application');
  const s = getContainer().services;
  let data, project, ext;
  try {
    [data, project, ext] = await Promise.all([
      s.application.get(actor, id),
      s.projects.getForOwner(actor, id),
      s.externalApplication.status(actor, id),
    ]);
  } catch (e) {
    if (e instanceof DomainError && e.code === 'project.not_found') notFound();
    throw e;
  }
  const isOwner =
    actor.kind === 'user' && project.members.some((m) => m.userId === actor.userId && m.role === 'OWNER');
  if (!project.dpgIntent) {
    const me = actor.kind === 'user' && project.members.find((m) => m.userId === actor.userId)?.role;
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-medium">{t('title')}</h2>
        <DpgIntent
          projectId={id}
          intent={project.dpgIntent}
          canEdit={me === 'OWNER' || me === 'MAINTAINER'}
          messages={(await getMessages()).DpgIntent as Record<string, unknown>}
        />
      </div>
    );
  }
  const { check } = data;
  const asked = data.questions.filter((q) => q.asked);
  const textOf = new Map(data.questions.map((q) => [q.id, q.text]));
  const kinds = ['missing_required', 'invalid', 'suggestion_pending', 'unconfirmed'] as const;
  return (
    <div className="space-y-8">
      <header data-project-tour="application-intro" className="space-y-1">
        <h2 className="text-xl font-medium">{t('title')}</h2>
        <p className="max-w-[70ch] text-sm text-muted-foreground">
          {t('intro', { version: data.formVersion })}
        </p>
      </header>

      {/* The answers are the work; where they stand and how to send them stay beside it on wide screens. */}
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <aside className="contents space-y-8 lg:sticky lg:block lg:top-24 lg:order-2 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:pb-4">
          <section
            data-project-tour="application-checklist"
            aria-labelledby="chk-h"
            className="order-1 space-y-3 rounded-card border border-border bg-card p-5 text-sm"
          >
            <h3 id="chk-h" className="text-lg font-medium">
              {t('checklist')}
            </h3>
            <p>{t('required', { done: check.requiredAnswered, total: check.requiredTotal })}</p>
            <p>{t('confirmed', { done: check.confirmed, total: check.asked })}</p>
            <p role="status" className={`font-medium ${check.complete ? 'text-signal-text' : 'text-warn'}`}>
              {check.complete ? t('complete') : t('incomplete')}
            </p>
            {kinds.map((k) => {
              const list = check.issues.filter((i) => i.kind === k);
              return list.length ? (
                <details key={k} className="border-t border-border pt-3">
                  <summary className="cursor-pointer font-medium">
                    {t(`issue.${k}`, { n: list.length })}
                  </summary>
                  <ul className="mt-2 max-h-60 list-disc space-y-1 overflow-y-auto pl-5">
                    {list.map((i) => (
                      <li key={i.questionId}>
                        <a
                          href={`#q-${i.questionId}`}
                          className="underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
                        >
                          {textOf.get(i.questionId)}
                        </a>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null;
            })}
            <div className="border-t border-border pt-3">
              <Refresh projectId={id} />
            </div>
          </section>

          <section aria-labelledby="exp-h" className="order-3 space-y-3 text-sm">
            <h3 id="exp-h" className="text-lg font-medium">
              {t('submitTitle')}
            </h3>
            <p className="text-muted-foreground">
              {t.rich('portalGuide', {
                portal: (chunks) => (
                  <a
                    href={ext.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-foreground underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
                  >
                    {chunks}
                  </a>
                ),
              })}
            </p>
            {isOwner ? (
              <p className="flex flex-wrap gap-2">
                {(['md', 'txt', 'json'] as const).map((f) => (
                  <a
                    key={f}
                    href={`/api/v1/projects/${id}/application/export?format=${f}`}
                    download
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    {t(`export.${f}`)}
                  </a>
                ))}
              </p>
            ) : (
              <p className="text-muted-foreground">{t('ownerExports')}</p>
            )}
            <ExternalStatus
              projectId={id}
              canEdit={isOwner}
              status={ext.status ? JSON.parse(JSON.stringify(ext.status)) : null}
              verified={ext.verification ? { url: ext.verification.url } : null}
            />
          </section>
        </aside>

        <ol
          data-project-tour="application-answers"
          className="order-2 min-w-0 divide-y divide-border border-y border-border lg:order-1"
        >
          {asked.map((q) => (
            <QuestionCard key={q.id} projectId={id} q={JSON.parse(JSON.stringify(q))} />
          ))}
        </ol>
      </div>
    </div>
  );
}
