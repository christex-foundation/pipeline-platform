import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Reveal } from '@/components/motion';
import { PageHeader } from '@/components/page-header';
import { PhotoSlot } from '@/components/brand/photo-slot';
import { MorsePattern } from '@/components/brand/morse-pattern';
import { REPO } from '@/components/site-footer';
import { staticMeta } from '@/lib/seo';

export const generateMetadata = () => staticMeta('about', '/about');

const shell = 'mx-auto max-w-7xl px-5 sm:px-8';
const link =
  'inline-flex min-h-11 items-center underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current';
const ROLES = ['owners', 'contributors', 'funders'] as const;
const DOCS = [
  ['source', ''],
  ['governance', '/blob/main/GOVERNANCE.md'],
  ['contributing', '/blob/main/CONTRIBUTING.md'],
  ['conduct', '/blob/main/CODE_OF_CONDUCT.md'],
  ['security', '/blob/main/SECURITY.md'],
] as const;

export default async function AboutPage() {
  const t = await getTranslations('AboutPage');
  const row = `${shell} grid gap-8 py-16 sm:py-24 lg:grid-cols-[1fr_2fr] lg:gap-16`;
  return (
    <main className="sections">
      <PageHeader title={t('title')} lede={t('lede')} pip={{ seed: 12, mood: 'happy' }} />

      <section aria-labelledby="why-h" className={row}>
        <h2 id="why-h">{t('whyTitle')}</h2>
        <div className="max-w-[62ch] space-y-5 text-lg">
          {(t.raw('why') as string[]).map((para) => (
            <p key={para.slice(0, 24)}>{para}</p>
          ))}
        </div>
      </section>

      <section aria-labelledby="roles-h" className="border-y border-border bg-surface">
        <div className={row}>
          <div>
            <h2 id="roles-h">{t('rolesTitle')}</h2>
            <Link
              href="/tour"
              className="group mt-6 inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
            >
              {t('tourCta')}
              <ArrowRight
                aria-hidden
                className="size-4 transition-transform duration-(--dur-short) group-hover:translate-x-0.5"
              />
            </Link>
          </div>
          <ul className="divide-y divide-border border-y border-border">
            {ROLES.map((k, i) => (
              <Reveal
                as="li"
                key={k}
                delay={i * 0.05}
                className="grid gap-1 py-6 sm:grid-cols-[12rem_1fr] sm:gap-6"
              >
                <h3 className="font-body text-base font-semibold tracking-normal">{t(`roles.${k}.t`)}</h3>
                <p className="text-muted-foreground">{t(`roles.${k}.b`)}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Who is behind it, beside the city it is built in. */}
      <section
        aria-labelledby="team-h"
        className={`${shell} grid gap-10 py-16 sm:py-24 lg:grid-cols-12 lg:items-end`}
      >
        <PhotoSlot
          file="freetown-dusk.jpg"
          alt={t('photo')}
          hint="Freetown from the hills at dusk, the bay behind (docs/brand/image-prompts.md, 5)"
          className="aspect-[21/9] rounded-card bg-card lg:col-span-8"
        >
          <MorsePattern cover dit={false} seed={41} cols={42} rows={18} density={0.6} className="size-full" />
        </PhotoSlot>
        <div className="lg:col-span-4">
          <h2 id="team-h">{t('teamTitle')}</h2>
          <p className="mt-5 max-w-[40ch] text-lg">{t('team')}</p>
        </div>
      </section>

      <section aria-labelledby="open-h" className="border-t border-border">
        <div className={row}>
          <h2 id="open-h">{t('openTitle')}</h2>
          <div className="space-y-6">
            <p className="max-w-[62ch] text-lg">{t('open')}</p>
            <ul className="flex flex-wrap gap-2">
              {DOCS.map(([k, path]) => (
                <li key={k}>
                  <a
                    href={`${REPO}${path}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-field px-4 text-sm transition-colors duration-(--dur-micro) hover:border-ink-3 hover:bg-accent"
                  >
                    {t(`links.${k}`)}
                    <ArrowUpRight aria-hidden className="size-3.5 text-muted-foreground" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="limits-h" className={`${shell} pb-8`}>
        <div className="grid gap-6 rounded-card border-t-2 border-signal bg-card p-8 sm:p-12 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <h2 id="limits-h">{t('limitsTitle')}</h2>
          <div>
            <p className="max-w-[62ch] text-muted-foreground">{t('limits')}</p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-semibold">
              <Link href="/compliance" className={link}>
                {t('limitsLink')}
              </Link>
              <Link href="/digital-public-goods" className={link}>
                {t('dpgLink')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
