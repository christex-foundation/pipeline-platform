import { ExternalLink } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';
import { AdminPage, Empty, guarded, Panel, Pill, STEP_UP, StepUpPage } from '../ui';
import { VerifyRegistry } from './verify';

/** Owners who report DPG recognition. Open the registry entry by hand, then verify (P3.8). */
export default async function RecognitionPage() {
  const t = await getTranslations('Recognition');
  const tp = await getTranslations('AdminPages');
  const title = (await getTranslations('AdminShell'))('recognition');
  const rows = await guarded(async () =>
    getContainer().services.externalApplication.queue(await currentActor()),
  );
  if (rows === STEP_UP) return <StepUpPage title={title} lede={t('help')} />;

  return (
    <AdminPage
      title={title}
      lede={t('help')}
      meta={<Pill tone={rows.length ? 'signal' : 'neutral'}>{tp('waiting', { n: rows.length })}</Pill>}
    >
      {rows.length === 0 ? (
        <Empty>{tp('recognitionEmpty')}</Empty>
      ) : (
        <Panel>
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li
                key={r.projectId}
                id={`r-${r.projectId}`}
                className="grid items-center gap-x-6 gap-y-3 px-5 py-4 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]"
              >
                <p className="font-medium">{r.project.name}</p>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{tp('registry')}</p>
                  {r.registryUrl ? (
                    <a
                      href={r.registryUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="mt-0.5 inline-flex items-center gap-1 text-sm break-all underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
                    >
                      {r.registryUrl}
                      <ExternalLink aria-hidden className="size-3 shrink-0" />
                    </a>
                  ) : (
                    <p className="mt-0.5 text-sm text-muted-foreground">{tp('noRegistry')}</p>
                  )}
                </div>
                <VerifyRegistry projectId={r.projectId} url={r.registryUrl ?? ''} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </AdminPage>
  );
}
