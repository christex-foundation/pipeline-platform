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
const gap = 'py-[var(--section-gap-s)]';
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
  const [first, ...rest] = t.raw('why') as string[];
  return (
    <main className="sections">
      <PageHeader title={t('title')} lede={t('lede')} pip={{ seed: 12, mood: 'happy' }} />

      {/* The argument, read as an essay: the problem large, the answer beneath it. */}
      <section aria-labelledby="why-h" className={`${shell} ${gap} grid gap-10 lg:grid-cols-12`}>
        <h2 id="why-h" className="lg:col-span-12">
          {t('whyTitle')}
        </h2>
        <p className="max-w-[36ch] text-2xl leading-snug sm:text-3xl lg:col-span-9">{first}</p>
        <div className="max-w-[60ch] space-y-5 text-lg text-ink-2 lg:col-span-7 lg:col-start-5">
          {rest.map((para) => (
            <p key={para.slice(0, 24)}>{para}</p>
          ))}
        </div>
      </section>

      {/* The city it is built in, wide, with who builds it underneath. */}
      <section aria-labelledby="team-h" className={`${shell} pb-[var(--section-gap-s)]`}>
        <PhotoSlot
          file="freetown-dusk.jpg"
          alt={t('photo')}
          hint="Freetown from the hills at dusk, the bay behind (docs/brand/image-prompts.md, 5)"
          className="aspect-[4/3] rounded-card bg-card sm:aspect-[21/9]"
        >
          <MorsePattern cover dit={false} seed={41} cols={42} rows={18} density={0.6} className="size-full" />
        </PhotoSlot>
        <div className="mt-8 grid gap-4 lg:grid-cols-12">
          <h2 id="team-h" className="lg:col-span-5">
            {t('teamTitle')}
          </h2>
          <p className="max-w-[40ch] text-xl lg:col-span-6 lg:col-start-7 lg:pt-2">{t('team')}</p>
        </div>
      </section>

      <section aria-labelledby="roles-h" className="night">
        <div className={`${shell} ${gap}`}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="roles-h">{t('rolesTitle')}</h2>
            <Link
              href="/tour"
              className="group inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
            >
              {t('tourCta')}
              <ArrowRight
                aria-hidden
                className="size-4 transition-transform duration-(--dur-short) group-hover:translate-x-0.5"
              />
            </Link>
          </div>
          <ul className="mt-12 border-b border-border">
            {ROLES.map((k, i) => (
              <Reveal
                as="li"
                key={k}
                delay={i * 0.06}
                className="grid gap-3 border-t border-border py-8 md:grid-cols-12 md:gap-10"
              >
                <h3 className="text-2xl font-medium md:col-span-5 sm:text-3xl">{t(`roles.${k}.t`)}</h3>
                <p className="max-w-[52ch] text-lg text-ink-2 md:col-span-7">{t(`roles.${k}.b`)}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="open-h" className={`${shell} ${gap} grid gap-12 lg:grid-cols-12`}>
        <div className="lg:col-span-5">
          <h2 id="open-h">{t('openTitle')}</h2>
          <p className="mt-6 max-w-[48ch] text-lg text-ink-2">{t('open')}</p>
        </div>
        <ul className="divide-y divide-border border-y border-border lg:col-span-6 lg:col-start-7">
          {DOCS.map(([k, path]) => (
            <li key={k}>
              <a
                href={`${REPO}${path}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-h-14 items-center justify-between gap-4 px-1 text-lg transition-colors duration-(--dur-micro) hover:bg-card"
              >
                {t(`links.${k}`)}
                <ArrowUpRight
                  aria-hidden
                  className="size-4 text-muted-foreground transition-transform duration-(--dur-short) group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="limits-h" className={`${shell} pb-[var(--section-gap-s)]`}>
        <div className="rounded-card border-t-2 border-signal bg-card p-8 sm:p-12">
          <h2 id="limits-h">{t('limitsTitle')}</h2>
          <p className="mt-5 max-w-[62ch] text-lg text-ink-2">{t('limits')}</p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-semibold">
            <Link href="/compliance" className={link}>
              {t('limitsLink')}
            </Link>
            <Link href="/digital-public-goods" className={link}>
              {t('dpgLink')}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
