import { CURRENT_STANDARD } from '@pipeline/dpg-standard';
import { ArrowUpRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { ReadinessSignal } from '@/components/brand/readiness-signal';
import { Reveal } from '@/components/motion';
import { PageHeader } from '@/components/page-header';
import { REPO } from '@/components/site-footer';
import { staticMeta } from '@/lib/seo';

export const generateMetadata = () => staticMeta('compliance', '/compliance');

const TOP = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const link =
  'inline-flex min-h-11 items-center gap-1.5 underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current';

/** Raydr's own register (docs/compliance), summarised. Update the copy in Pages.compliance with the register. */
export default async function CompliancePage() {
  const t = await getTranslations('Pages.compliance');
  const name = (id: string) => CURRENT_STANDARD.indicators.find((i) => i.id === id)?.name ?? id;
  const openOf = (id: string) => t.raw(`items.${id}.open`) as string[];
  const openCount = TOP.filter((id) => openOf(id).length > 0).length;
  const met = TOP.length - openCount;
  const status = (n: number) => (n ? t('openCount', { count: n }) : t('none'));
  return (
    <main>
      <PageHeader title={t('title')} lede={t('lede')} pip={{ seed: 61, mood: 'thinking' }}>
        <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3">
          <ReadinessSignal met={met} total={TOP.length} className="h-2.5 gap-1.5 sm:h-4 sm:gap-2.5" />
          <p className="text-ink-2">
            {t('clear', { met })}. {t('summary', { open: openCount })}.
          </p>
        </div>
      </PageHeader>

      {/* The report card: all nine at a glance, each a jump to its entry below. */}
      <nav aria-label={t('jump')} className="mx-auto max-w-7xl px-5 pt-14 sm:px-8 sm:pt-20">
        <ol className="grid gap-px overflow-hidden rounded-card border border-border bg-border sm:grid-cols-3">
          {TOP.map((id) => {
            const n = openOf(id).length;
            return (
              <li key={id} className="bg-background">
                <a
                  href={`#indicator-${id}`}
                  className="group flex h-full items-start gap-4 p-5 transition-colors duration-(--dur-micro) hover:bg-card"
                >
                  <span aria-hidden className="mt-1.5 flex w-6.5 shrink-0">
                    <span className={`h-2.5 rounded-full ${n ? 'w-6.5 bg-field/45' : 'w-2.5 bg-signal'}`} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium group-hover:underline group-hover:decoration-signal group-hover:decoration-2 group-hover:underline-offset-4">
                      <span data-num>{id}</span> {name(id)}
                    </span>
                    <span className={`mt-1 block text-sm ${n ? 'text-warn' : 'text-signal-text'}`}>
                      {status(n)}
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>

      <ol className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
        {TOP.map((id, i) => {
          const open = openOf(id);
          return (
            <Reveal
              as="li"
              key={id}
              delay={Math.min(i, 3) * 0.04}
              className="border-t border-border py-10 last:border-b"
            >
              <article
                id={`indicator-${id}`}
                aria-labelledby={`indicator-${id}-h`}
                className="grid scroll-mt-24 gap-6 lg:grid-cols-12 lg:gap-10"
              >
                <div className="lg:col-span-5">
                  <span className="text-4xl text-muted-foreground" data-num aria-hidden>
                    {id.padStart(2, '0')}
                  </span>
                  <h2 id={`indicator-${id}-h`} className="mt-3 text-xl font-medium sm:text-2xl">
                    {name(id)}
                  </h2>
                  <a
                    href={`${REPO}/blob/main/docs/compliance/indicator-${id}.md`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${link} mt-3 text-sm`}
                  >
                    {t('evidence')}
                    <ArrowUpRight aria-hidden className="size-3.5" />
                  </a>
                </div>
                <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
                  <div className="border-l-2 border-signal pl-4">
                    <h3 className="text-sm font-medium text-signal-text">{t('done')}</h3>
                    <p className="mt-2">{t(`items.${id}.done`)}</p>
                  </div>
                  <div className={`border-l-2 pl-4 ${open.length ? 'border-warn' : 'border-border'}`}>
                    <h3
                      className={`text-sm font-medium ${open.length ? 'text-warn' : 'text-muted-foreground'}`}
                    >
                      {open.length ? t('open') : t('none')}
                    </h3>
                    {open.length > 0 && (
                      <ul className="mt-2 space-y-2">
                        {open.map((o) => (
                          <li key={o}>{o}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            </Reveal>
          );
        })}
      </ol>

      <div className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <a
          href={`${REPO}/tree/main/docs/compliance`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${link} font-semibold`}
        >
          {t('register')}
          <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </div>
    </main>
  );
}
