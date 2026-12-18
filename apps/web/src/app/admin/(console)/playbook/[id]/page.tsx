import Link from 'next/link';
import { getFormatter } from 'next-intl/server';
import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';
import { AdminPage, Facts, guarded, Panel, Pill, STEP_UP, StepUpPage, tbl } from '../../ui';
import { EntryActions, EntryForm } from '../entry-form';
import { playbookMessages, STATUS_TONE } from '../shared';

export default async function PlaybookEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t, messages } = await playbookMessages();
  const format = await getFormatter();
  const data = await guarded(
    async () => getContainer().services.playbook.get(await currentActor(), id),
    ['playbook.not_found'],
  );
  if (data === STEP_UP) return <StepUpPage title={t('title')} />;
  const { entry: e, versions, gaps, feedback, reasons, samples } = data;
  const day = (d: Date | null) => d && format.dateTime(d, { dateStyle: 'medium' });
  const yesNo = (on: boolean) => (
    <Pill tone={on ? 'signal' : 'neutral'}>{t(on ? 'suggested' : 'notSuggested')}</Pill>
  );
  const hasPublished = versions.some((v) => v.status === 'PUBLISHED' && v.id !== e.id);

  return (
    <AdminPage
      title={e.title}
      lede={e.key}
      back={{ href: '/admin/playbook', label: t('title') }}
      meta={
        <Pill tone={STATUS_TONE[e.status]}>
          {t(`status.${e.status}`)} · {t('version', { n: e.version })}
        </Pill>
      }
    >
      <Panel id="actions-h" title={t('actions')}>
        <div className="space-y-3 border-t border-border p-5 text-sm">
          <p className="max-w-[70ch] text-muted-foreground">{t(`statusHelp.${e.status}`)}</p>
          {e.status === 'DRAFT' && gaps.length > 0 && (
            <div>
              <p className="font-medium">{t('gaps')}</p>
              <ul className="list-disc pl-5">
                {gaps.map((g) => (
                  <li key={g}>{t(`gap.${g}`)}</li>
                ))}
              </ul>
            </div>
          )}
          <EntryActions
            id={e.id}
            status={e.status}
            canPublish={gaps.length === 0}
            hasDraft={versions.some((v) => v.status === 'DRAFT')}
            messages={messages}
          />
        </div>
      </Panel>

      <Panel id="entry-h" title={t('entry')}>
        <div className="border-t border-border">
          {e.status === 'DRAFT' ? (
            <EntryForm
              id={e.id}
              messages={messages}
              initial={{
                ...e,
                reviewedAt: e.reviewedAt?.toISOString() ?? null,
                recheckAt: e.recheckAt?.toISOString() ?? null,
              }}
            />
          ) : (
            <div className="p-5">
              <Facts
                items={[
                  [t('fields.stage'), t(`stages.${e.stage}`)],
                  [t('fields.area'), t(`areas.${e.area}`)],
                  [t('fields.why'), e.why],
                  [t('fields.doneWhen'), e.doneWhen],
                  [t('fields.evidenceNeeded'), e.evidenceNeeded],
                  [t('fields.suggestedTasks'), e.suggestedTasks.join('\n')],
                  [
                    t('fields.completion'),
                    e.completion === 'METRIC'
                      ? `${t('completions.METRIC')}: ${e.metricTarget} ${e.metricLabel}`
                      : t(`completions.${e.completion}`),
                  ],
                  [
                    t('fields.repeatEvery'),
                    e.repeatEvery &&
                      [
                        t(`repeats.${e.repeatEvery}`),
                        e.dueDay && t('dueOn', { day: e.dueDay, month: e.dueMonth ?? 0 }),
                      ]
                        .filter(Boolean)
                        .join(', '),
                  ],
                  [t('fields.countries'), e.countries.join(', ') || t('everyone')],
                  [t('fields.sectors'), e.sectors.map((x) => t(`sectors.${x}`)).join(', ') || t('everyone')],
                  [t('fields.paths'), e.paths.map((x) => t(`paths.${x}`)).join(', ') || t('everyone')],
                  [t('fields.sourceUrl'), e.sourceUrl],
                  [t('fields.reviewedBy'), e.reviewedBy],
                  [t('fields.reviewedAt'), day(e.reviewedAt)],
                  [t('fields.recheckAt'), day(e.recheckAt)],
                ]}
              />
            </div>
          )}
        </div>
      </Panel>

      <Panel id="test-h" title={t('test')}>
        <p className="max-w-[70ch] px-5 pb-4 text-sm text-muted-foreground">
          {t('testHelp', { stage: t(`stages.${e.stage}`) })}
        </p>
        <div className="overflow-x-auto border-t border-border">
          <table className={tbl.table}>
            <thead className={tbl.head}>
              <tr className={tbl.headRow}>
                <th scope="col" className={tbl.th}>
                  {t('cols.sample')}
                </th>
                <th scope="col" className={tbl.th}>
                  {t('cols.thisVersion')}
                </th>
                {hasPublished && (
                  <th scope="col" className={tbl.th}>
                    {t('cols.published')}
                  </th>
                )}
                <th scope="col" className={tbl.th}>
                  {t('cols.alongside')}
                </th>
              </tr>
            </thead>
            <tbody className={tbl.body}>
              {samples.map((s) => (
                <tr key={s.key} className={tbl.row}>
                  <th scope="row" className={`${tbl.td} font-normal`}>
                    {t(`samples.${s.key}`)}
                  </th>
                  <td className={tbl.td}>{yesNo(s.suggested)}</td>
                  {hasPublished && <td className={tbl.td}>{yesNo(s.publishedSuggested)}</td>}
                  <td className={`${tbl.td} text-muted-foreground`}>
                    {s.alongside.join('; ') || t('nothingElse')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel id="feedback-h" title={t('feedback')}>
        <div className="space-y-5 border-t border-border p-5">
          <Facts
            cols={3}
            items={(['accepted', 'edited', 'dismissed', 'waiting'] as const).map((k) => [
              t(`outcome.${k}`),
              String(feedback[k]),
            ])}
          />
          <div className="text-sm">
            <p className="font-medium">{t('reasons')}</p>
            {reasons.length === 0 ? (
              <p className="text-muted-foreground">{t('reasonsEmpty')}</p>
            ) : (
              <ul className="list-disc pl-5">
                {reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Panel>

      <Panel id="versions-h" title={t('versions')}>
        <ul className="divide-y divide-border border-t border-border text-sm">
          {versions.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3">
              {v.id === e.id ? (
                <span className="font-medium">{t('version', { n: v.version })}</span>
              ) : (
                <Link href={`/admin/playbook/${v.id}`} className="underline underline-offset-4">
                  {t('version', { n: v.version })}
                </Link>
              )}
              <span className="flex items-center gap-2 text-muted-foreground">
                {v.publishedAt && t('publishedOn', { date: day(v.publishedAt)! })}
                <Pill tone={STATUS_TONE[v.status]}>{t(`status.${v.status}`)}</Pill>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </AdminPage>
  );
}
