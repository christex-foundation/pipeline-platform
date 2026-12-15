import { CURRENT_STANDARD } from '@pipeline/dpg-standard';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Reveal } from '@/components/motion';
import { ProjectCard } from '@/components/project-card';
import { buttonVariants } from '@/components/ui/button';
import { getContainer } from '@/server/container';
import { contributorsBySlug } from '@/server/contributors';
import { HeroAssessment, type HeroRow } from './_landing/hero-assessment';
import { SmoothScroll } from './_landing/smooth-scroll';
import { PipelineStages } from './_landing/pipeline-stages';
import { MorsePattern } from '@/components/brand/morse-pattern';
import { Dit } from '@/components/brand/dit';
import { PhotoSlot } from '@/components/brand/photo-slot';
import { ReadinessSignal } from '@/components/brand/readiness-signal';
import { JsonLd } from '@/components/json-ld';
import { siteUrl, staticMeta } from '@/lib/seo';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const m = await staticMeta('home', '/');
  return { ...m, title: { absolute: String(m.title) } };
}

// Reads the database on every request (CDN caching is on the public API); never prerendered at build time.
export const dynamic = 'force-dynamic';

const TOP = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
// The example outcome: illustrative, and labelled "Example" on the page.
const EXAMPLE: Record<(typeof TOP)[number], HeroRow['status']> = {
  '1': 'MET',
  '2': 'MET',
  '3': 'MET',
  '4': 'MET',
  '5': 'PARTIAL',
  '6': 'MET',
  '7': 'HUMAN',
  '8': 'MET',
  '9': 'MET',
};
const EXAMPLE_MET = Object.values(EXAMPLE).filter((s) => s === 'MET').length;
const STANDARD_URL = 'https://github.com/DPGAlliance/DPG-Standard/blob/main/standard.md';
const shell = 'mx-auto w-full max-w-7xl px-5 sm:px-8';
const section = 'py-[var(--section-gap)]';

export default async function Home() {
  const t = await getTranslations('Home');
  const latest = await getContainer().services.publicDiscovery.list({});
  const shown = latest.items.slice(0, 3);
  const people = await contributorsBySlug(shown.map((p) => p.slug));
  const name = (id: string) => CURRENT_STANDARD.indicators.find((i) => i.id === id)?.name ?? id;
  const rows = TOP.map((id) => ({ id, name: name(id), note: t(`indicators.${id}`), status: EXAMPLE[id] }));

  const base = siteUrl().origin;
  return (
    <main className="sections">
      <JsonLd
        data={{
          '@type': 'WebSite',
          name: 'Raydr',
          url: `${base}/`,
          publisher: { '@type': 'Organization', name: 'Christex Foundation' },
          potentialAction: {
            '@type': 'SearchAction',
            target: `${base}/explore?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        }}
      />
      <SmoothScroll />

      {/* Hero: a poster. The maintainer's photograph fills the indigo field; the head rests low on its calm side,
          beside the one object only Raydr has, a project's readiness as a line of Morse. */}
      <section className="night relative isolate flex min-h-[min(100dvh-4rem,56rem)] items-end overflow-hidden">
        <PhotoSlot
          file="hero-maintainer.jpg"
          alt={t('photos.hero')}
          hint="A maintainer at work in Freetown at dusk, calm dark area lower left (docs/brand/image-prompts.md, 1)"
          priority
          className="absolute inset-0 -z-10"
          imgClassName="object-[70%_40%]"
        >
          <MorsePattern dit={false} cover seed={3} cols={84} rows={36} density={0.55} className="size-full" />
        </PhotoSlot>
        {/* The scrim: the photograph darkens toward the head, so cotton type sits on it with no box. */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,var(--color-scrim)_0%,color-mix(in_oklch,var(--color-scrim)_80%,transparent)_42%,transparent_85%),linear-gradient(to_right,color-mix(in_oklch,var(--color-scrim)_70%,transparent)_0%,transparent_60%)]"
        />
        <div
          className={`${shell} grid gap-12 pt-32 pb-16 sm:pb-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end`}
        >
          <div className="animate-rise min-w-0">
            <h1 className="text-[length:var(--text-display-s)] leading-[1.04]">{t('headline')}</h1>
            <p className="lead mt-6 text-ink-2">{t('lede')}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/workspace/projects/new"
                prefetch={false}
                className={buttonVariants({ size: 'xl' })}
              >
                {t('register')}
              </Link>
              <Link href="/explore" className={buttonVariants({ size: 'xl', variant: 'outline' })}>
                {t('explore')}
              </Link>
            </div>
            <p className="mt-7 text-sm text-ink-2">{t('trust')}</p>
          </div>
          <Link
            href="#checks"
            className="group animate-rise min-w-0 border-t border-field pt-5 [animation-delay:120ms] lg:mb-2"
          >
            <span className="flex items-baseline justify-between gap-4 text-sm text-ink-2">
              <span>{t('hero.project')}</span>
              <span className="rounded-control border border-field px-2 py-0.5 text-xs">
                {t('hero.example')}
              </span>
            </span>
            <ReadinessSignal met={EXAMPLE_MET} className="mt-5 h-4 gap-2.5" />
            <span className="mt-4 block font-display text-lg group-hover:underline group-hover:decoration-signal group-hover:underline-offset-4">
              {t('signal', { met: EXAMPLE_MET, total: TOP.length })}
            </span>
          </Link>
        </div>
      </section>

      {/* The five steps, along a line the reader fills by scrolling. */}
      <section data-snap aria-labelledby="how-h" className={`${shell} ${section}`}>
        <div className="grid gap-x-8 gap-y-4 lg:grid-cols-12 lg:items-end">
          <h2 id="how-h" className="lg:col-span-7">
            {t('howTitle')}
          </h2>
          <p className="lead text-muted-foreground lg:col-span-4 lg:col-start-9">{t('howLede')}</p>
        </div>
        <div className="mt-16">
          <PipelineStages
            stages={(['register', 'review', 'assess', 'improve', 'apply'] as const).map((k) => ({
              title: t(`stages.${k}.title`),
              body: t(`stages.${k}.body`),
            }))}
          />
        </div>
      </section>

      {/* The nine checks: the product running them, each with what it asks for in plain words. */}
      <section id="checks" data-snap aria-labelledby="std-h" className="border-y border-border bg-card">
        <div className={`${shell} ${section} grid gap-14 lg:grid-cols-12`}>
          <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
            <h2 id="std-h">{t('standardTitle')}</h2>
            <p className="mt-6 max-w-[48ch] text-lg text-muted-foreground">{t('standardBody')}</p>
            <a
              href={STANDARD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
            >
              {t('standardLink')}
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
          </div>
          <div className="min-w-0 lg:col-span-7">
            <HeroAssessment
              rows={rows}
              labels={{
                example: t('hero.example'),
                project: t('hero.project'),
                checking: t('hero.checking'),
                done: t('hero.done'),
                replay: t('hero.replay'),
                met: t('hero.met'),
                footnote: t('hero.footnote'),
                status: { MET: t('hero.MET'), PARTIAL: t('hero.PARTIAL'), HUMAN: t('hero.HUMAN') },
              }}
            />
          </div>
        </div>
      </section>

      {/* Contributors and funders, beside the people doing the work. */}
      <section
        data-snap
        aria-labelledby="roles-h"
        className={`${shell} ${section} grid gap-14 lg:grid-cols-12 lg:items-center`}
      >
        <PhotoSlot
          file="contributors-pairing.jpg"
          alt={t('photos.contributors')}
          hint="Two developers pair-programming in a Freetown tech hub, window light from the left (docs/brand/image-prompts.md, 2)"
          className="aspect-[4/5] rounded-card bg-card lg:col-span-5"
        >
          <MorsePattern
            cover
            seed={17}
            mood="happy"
            cols={10}
            rows={12}
            density={0.6}
            className="size-full"
          />
        </PhotoSlot>
        <div className="min-w-0 lg:col-span-6 lg:col-start-7">
          <h2 id="roles-h">{t('rolesTitle')}</h2>
          <div className="mt-12 divide-y divide-border border-y border-border">
            {(
              [
                ['contributors', '/tasks'],
                ['funders', '/explore?ready=50'],
              ] as const
            ).map(([k, href]) => (
              <div key={k} className="py-8">
                <h3>{t(`${k}.title`)}</h3>
                <p className="mt-3 max-w-[52ch] text-muted-foreground">{t(`${k}.body`)}</p>
                <Link
                  href={href}
                  className="group mt-5 inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
                >
                  {t(`${k}.cta`)}
                  <ArrowRight
                    aria-hidden
                    className="size-4 transition-transform duration-(--dur-short) group-hover:translate-x-0.5"
                  />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* The real app, leading to the full tour. */}
      <section data-snap aria-labelledby="tour-h" className={`${shell} pb-[var(--section-gap)]`}>
        <div className="grid gap-x-8 gap-y-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <h2 id="tour-h">{t('tourTitle')}</h2>
            <p className="lead mt-5 text-muted-foreground">{t('tourBody')}</p>
          </div>
          <Link
            href="/tour"
            className={`${buttonVariants({ variant: 'outline', size: 'xl' })} justify-self-start lg:col-span-4 lg:justify-self-end`}
          >
            {t('tourCta')}
          </Link>
        </div>
        <Link
          href="/tour"
          aria-label={t('tourCta')}
          data-kind="product"
          className="mt-12 block overflow-hidden rounded-card border border-border bg-card transition-colors duration-(--dur-short) hover:border-field"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static screenshot below the fold */}
          <img
            src="/tour/preview.webp"
            width={1200}
            height={750}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-auto w-full"
          />
        </Link>
      </section>

      {shown.length > 0 && (
        <section data-snap aria-labelledby="latest-h" className="border-t border-border">
          <div className={`${shell} ${section}`}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="latest-h">{t('latest')}</h2>
              <Link
                href="/explore"
                className="inline-flex min-h-11 items-center font-semibold underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
              >
                {t('seeAll')}
              </Link>
            </div>
            <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((p, i) => (
                <Reveal as="li" key={p.slug} delay={i * 0.06}>
                  <ProjectCard p={p} contributors={people[p.slug]} />
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Questions, opening with the limits: what Raydr won't do, said as plainly as what it does. */}
      <section aria-labelledby="faq-h" className="border-t border-border bg-card">
        <div className={`${shell} ${section} grid gap-14 lg:grid-cols-12`}>
          <div className="lg:col-span-4">
            <h2 id="faq-h">{t('faqTitle')}</h2>
            <p className="mt-6 max-w-[40ch] text-muted-foreground">
              {t.rich('openSource', {
                link: (c) => (
                  <Link
                    href="/compliance"
                    className="font-semibold text-foreground underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
                  >
                    {c}
                  </Link>
                ),
              })}
            </p>
          </div>
          <div className="min-w-0 lg:col-span-8">
            <h3>{t('limitsTitle')}</h3>
            <dl className="mt-8 grid gap-8 sm:grid-cols-3">
              {(['certify', 'money', 'submit'] as const).map((k) => (
                <div key={k} className="border-t-2 border-signal pt-4">
                  <dt className="font-semibold">{t(`limits.${k}.title`)}</dt>
                  <dd className="mt-2 text-muted-foreground">{t(`limits.${k}.body`)}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-16 divide-y divide-border border-y border-border">
              {(['what', 'who', 'certify', 'contribute', 'registry', 'openSource'] as const).map((k) => (
                <details key={k} className="faq group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold hover:text-ink-2 [&::-webkit-details-marker]:hidden">
                    {t(`faq.${k}.q`)}
                    <span
                      aria-hidden
                      className="relative size-4 shrink-0 before:absolute before:top-1/2 before:left-0 before:h-0.5 before:w-4 before:bg-current after:absolute after:top-0 after:left-1/2 after:h-4 after:w-0.5 after:-translate-x-1/2 after:bg-current after:transition-transform after:duration-(--dur-short) group-open:after:scale-y-0"
                    />
                  </summary>
                  <p className="max-w-[65ch] pb-6 text-muted-foreground">{t(`faq.${k}.a`)}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Close: the hero's action again, on the hero's indigo, with Dit signing off. */}
      <section
        data-snap
        data-flush
        aria-labelledby="close-h"
        className="night relative isolate overflow-hidden"
      >
        <MorsePattern
          dit={false}
          seed={29}
          cols={30}
          rows={10}
          density={0.6}
          className="absolute inset-y-0 right-0 -z-10 hidden h-full w-auto opacity-70 lg:block"
        />
        <div className={`${shell} grid gap-10 py-[var(--section-gap-s)] lg:grid-cols-12 lg:items-center`}>
          <div className="lg:col-span-7">
            <h2 id="close-h">{t('closeTitle')}</h2>
            <p className="lead mt-5 text-ink-2">{t('closeBody')}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/workspace/projects/new"
                prefetch={false}
                className={buttonVariants({ size: 'xl' })}
              >
                {t('register')}
              </Link>
              <Link href="/explore" className={buttonVariants({ variant: 'outline', size: 'xl' })}>
                {t('explore')}
              </Link>
            </div>
          </div>
          {/* Dit signs off; its eyes follow the pointer. */}
          <Dit
            mood="idle"
            className="hidden size-40 justify-self-end lg:col-span-4 lg:col-start-9 lg:block"
          />
        </div>
      </section>
    </main>
  );
}
