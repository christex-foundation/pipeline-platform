import { ROADMAP_STAGES } from '@pipeline/contracts';
import Link from 'next/link';
import { getFormatter } from 'next-intl/server';
import { buttonVariants } from '@/components/ui/button';
import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';
import { AdminPage, Empty, guarded, Panel, Pill, STEP_UP, StepUpPage, tbl } from '../ui';
import { playbookMessages, STATUS_TONE } from './shared';

export default async function PlaybookPage() {
  const { t } = await playbookMessages();
  const format = await getFormatter();
  const data = await guarded(async () => getContainer().services.playbook.overview(await currentActor()));
  if (data === STEP_UP) return <StepUpPage title={t('title')} lede={t('lede')} />;
  const { entries, due } = data;
  const applies = (e: (typeof entries)[number]) =>
    [...e.countries, ...e.sectors.map((x) => t(`sectors.${x}`)), ...e.paths.map((x) => t(`paths.${x}`))].join(
      ', ',
    ) || t('everyone');

  return (
    <AdminPage
      title={t('title')}
      lede={t('lede')}
      meta={
        <Link href="/admin/playbook/new" className={buttonVariants()}>
          {t('new')}
        </Link>
      }
    >
      <Panel id="due-h" title={t('due')}>
        {due.length === 0 ? (
          <p className="border-t border-border px-5 py-4 text-sm text-muted-foreground">{t('dueEmpty')}</p>
        ) : (
          <ul className="divide-y divide-border border-t border-border text-sm">
            {due.map((d) => (
              <li
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3"
              >
                <Link href={`/admin/playbook/${d.id}`} className="underline underline-offset-4">
                  {d.title}
                </Link>
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Pill>{t(`areas.${d.area}`)}</Pill>
                  <Pill tone={d.overdue ? 'danger' : 'amber'}>
                    {t(d.overdue ? 'overdueSince' : 'dueOn', {
                      date: format.dateTime(d.recheckAt, { dateStyle: 'medium' }),
                    })}
                  </Pill>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {entries.length === 0 && <Empty>{t('empty')}</Empty>}
      {ROADMAP_STAGES.filter((s) => entries.some((e) => e.stage === s)).map((stage) => (
        <Panel key={stage} id={`stage-${stage}`} title={t(`stages.${stage}`)}>
          <div className="overflow-x-auto border-t border-border">
            <table className={tbl.table}>
              <thead className={tbl.head}>
                <tr className={tbl.headRow}>
                  {(['entry', 'area', 'appliesTo', 'version', 'feedback'] as const).map((c) => (
                    <th key={c} scope="col" className={tbl.th}>
                      {t(`cols.${c}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className={tbl.body}>
                {entries
                  .filter((e) => e.stage === stage)
                  .map((e) => (
                    <tr key={e.id} className={tbl.row}>
                      <td className={tbl.td}>
                        <Link
                          href={`/admin/playbook/${e.id}`}
                          className="font-medium underline underline-offset-4"
                        >
                          {e.title}
                        </Link>
                        <span className="block text-xs text-muted-foreground">{e.key}</span>
                      </td>
                      <td className={tbl.td}>{t(`areas.${e.area}`)}</td>
                      <td className={tbl.td}>{applies(e)}</td>
                      <td className={tbl.td}>
                        <span className="flex flex-wrap items-center gap-1.5">
                          <Pill tone={STATUS_TONE[e.status]}>
                            {t(`status.${e.status}`)} · {t('version', { n: e.version })}
                          </Pill>
                          {e.draftId && (
                            <Link
                              href={`/admin/playbook/${e.draftId}`}
                              className="text-xs underline underline-offset-4"
                            >
                              {t('openDraft')}
                            </Link>
                          )}
                        </span>
                      </td>
                      <td className={`${tbl.td} text-muted-foreground`}>{t('feedbackLine', e.feedback)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ))}
    </AdminPage>
  );
}
