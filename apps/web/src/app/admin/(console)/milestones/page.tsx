import { ExternalLink } from 'lucide-react';
import { getFormatter, getTranslations } from 'next-intl/server';
import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';
import { AdminPage, Empty, Facts, guarded, Panel, Pill, STEP_UP, StepUpPage } from '../ui';
import { Decide } from './decide';

/** Finished milestones whose founders asked Raydr to check the evidence (#191). */
export default async function MilestonesPage() {
  const t = await getTranslations('AdminMilestones');
  const tp = await getTranslations('AdminPages');
  const tr = await getTranslations('RoadmapPlan');
  const tc = await getTranslations('Company');
  const title = (await getTranslations('AdminShell'))('milestones');
  const format = await getFormatter();
  const rows = await guarded(async () =>
    getContainer().services.roadmaps.verificationQueue(await currentActor()),
  );
  if (rows === STEP_UP) return <StepUpPage title={title} lede={t('lede')} />;

  return (
    <AdminPage
      title={title}
      lede={t('lede')}
      meta={<Pill tone={rows.length ? 'signal' : 'neutral'}>{tp('waiting', { n: rows.length })}</Pill>}
    >
      {rows.length === 0 ? (
        <Empty>{t('empty')}</Empty>
      ) : (
        <ul className="space-y-4">
          {rows.map((m) => (
            <li key={m.id}>
              <Panel
                id={`m-${m.id}`}
                title={m.title}
                aside={
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Pill>{tr(`areas.${m.area}`)}</Pill>
                    {m.verificationRequestedAt &&
                      tp('submitted', {
                        date: format.dateTime(m.verificationRequestedAt, { dateStyle: 'medium' }),
                      })}
                  </span>
                }
              >
                <div className="grid gap-8 border-t border-border p-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
                  <Facts
                    items={[
                      [t('company'), `${m.roadmap.project.name} (${tc(`stages.${m.roadmap.stage}`)})`],
                      [t('why'), m.why],
                      [t('doneWhen'), m.playbookEntry?.doneWhen],
                      [t('evidenceNeeded'), m.playbookEntry?.evidenceNeeded],
                      [
                        t('number'),
                        m.completion === 'METRIC' &&
                          `${m.metricCurrent ?? 0} / ${m.metricTarget} ${m.metricLabel}`,
                      ],
                      [
                        t('link'),
                        m.evidenceUrl && (
                          <a
                            key="l"
                            href={m.evidenceUrl}
                            rel="noopener noreferrer nofollow"
                            target="_blank"
                            className="inline-flex items-center gap-1 break-all underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
                          >
                            {m.evidenceUrl}
                            <ExternalLink aria-hidden className="size-3 shrink-0" />
                          </a>
                        ),
                      ],
                      [
                        t('note'),
                        m.evidenceNote && (
                          <span key="n" className="whitespace-pre-wrap">
                            {m.evidenceNote}
                          </span>
                        ),
                      ],
                    ]}
                  />
                  <Decide
                    id={m.id}
                    labels={{ reason: t('reason'), verify: t('verify'), askMore: t('askMore') }}
                  />
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </AdminPage>
  );
}
