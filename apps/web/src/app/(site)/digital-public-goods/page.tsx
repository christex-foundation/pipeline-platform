import { CURRENT_STANDARD } from '@pipeline/dpg-standard';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { MorsePattern } from '@/components/brand/morse-pattern';
import { Reveal } from '@/components/motion';
import { PageHeader } from '@/components/page-header';
import { buttonVariants } from '@/components/ui/button';
import { staticMeta } from '@/lib/seo';

export const generateMetadata = () => staticMeta('dpg', '/digital-public-goods');

const shell = 'mx-auto max-w-7xl px-5 sm:px-8';
const KINDS = ['software', 'data', 'ai', 'content', 'standards'] as const;
const WHY = ['build', 'access', 'together', 'trust', 'local', 'interop'] as const;
const TOP = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export default async function DpgPage() {
  const t = await getTranslations('Pages.dpg');
  const th = await getTranslations('Home');
  const ta = await getTranslations('AboutPage');
  const name = (id: string) => CURRENT_STANDARD.indicators.find((i) => i.id === id)?.name ?? id;
  return (
    <main className="sections">
      <PageHeader title={t('title')} lede={t('lede')} pip={{ seed: 27 }} />

      {/* The definition, then the five forms it takes. */}
      <section aria-labelledby="kinds-h" className={`${shell} py-[var(--section-gap-s)]`}>
        <p className="max-w-[34ch] text-2xl leading-snug sm:text-3xl">{t('body')}</p>
        <h2 id="kinds-h" className="mt-20 sm:mt-28">
          {t('kindsTitle')}
        </h2>
        <ul className="mt-10 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-5">
          {KINDS.map((k, i) => (
            <Reveal as="li" key={k} delay={i * 0.05} className="border-t-2 border-foreground py-6">
              <h3 className="text-lg leading-tight font-medium">{t(`kinds.${k}.t`)}</h3>
              <p className="mt-3 text-ink-2">{t(`kinds.${k}.b`)}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      <section aria-labelledby="why-h" className="night">
        <div className={`${shell} py-[var(--section-gap-s)]`}>
          <h2 id="why-h">{t('whyTitle')}</h2>
          <ol className="mt-14 grid gap-x-16 md:grid-cols-2">
            {WHY.map((k, i) => (
              <li key={k} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-border py-8">
                <span className="text-signal-text" data-num aria-hidden>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="text-xl font-medium sm:text-2xl">{t(`why.${k}.t`)}</h3>
                  <p className="mt-3 max-w-[48ch] text-ink-2">{t(`why.${k}.b`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        aria-labelledby="std-h"
        className={`${shell} grid gap-12 py-[var(--section-gap-s)] lg:grid-cols-12 lg:gap-16`}
      >
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <h2 id="std-h">{t('standardTitle')}</h2>
            <p className="mt-5 text-ink-2">{t('standardBody')}</p>
            <Link
              href="/compliance"
              className="mt-6 inline-flex min-h-11 items-center font-semibold underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
            >
              {ta('limitsLink')}
            </Link>
          </div>
        </div>
        <ol className="divide-y divide-border border-y border-border lg:col-span-8">
          {TOP.map((id, i) => (
            <Reveal
              as="li"
              key={id}
              delay={Math.min(i, 4) * 0.04}
              className="grid grid-cols-[3rem_1fr] gap-x-4 py-6 sm:grid-cols-[4rem_1fr]"
            >
              <span className="text-3xl text-muted-foreground" data-num>
                {id}
              </span>
              <div>
                <h3 className="text-lg font-medium">{name(id)}</h3>
                <p className="mt-2 text-ink-2">{th(`indicators.${id}`)}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="cta-h"
        className={`${shell} grid items-center gap-10 border-t border-border py-[var(--section-gap-s)] lg:grid-cols-12`}
      >
        <div className="lg:col-span-7">
          <h2 id="cta-h">{t('ctaTitle')}</h2>
          <p className="mt-5 max-w-[55ch] text-ink-2">{t('ctaBody')}</p>
          <Link href="/workspace/projects/new" className={`${buttonVariants({ size: 'xl' })} mt-8`}>
            {th('register')}
            <ArrowRight aria-hidden />
          </Link>
        </div>
        <MorsePattern
          dit={false}
          seed={29}
          cols={12}
          rows={5}
          className="hidden w-full lg:col-span-5 lg:block"
        />
      </section>
    </main>
  );
}
