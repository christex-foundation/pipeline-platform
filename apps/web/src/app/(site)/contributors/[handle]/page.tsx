import { ANONYMOUS, DomainError } from '@pipeline/domain';
import type { Metadata } from 'next';
import { getTranslations as metaT } from 'next-intl/server';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations } from 'next-intl/server';
import { getContainer } from '@/server/container';
import { contributorsBySlug } from '@/server/contributors';
import { EmptyState } from '@/components/empty-state';
import { OwnerHeader } from '@/components/owner-header';
import { ProjectCard } from '@/components/project-card';
import { Report } from '@/components/report';
import { ShareLink } from '@/components/share-link';

export const dynamic = 'force-dynamic';

async function load(handle: string) {
  try {
    const s = getContainer().services;
    const [p, projects] = await Promise.all([
      s.contributors.publicPortfolio(handle),
      s.owners.personProjects(handle),
    ]);
    return { p, projects };
  } catch (e) {
    if (e instanceof DomainError && e.kind === 'NOT_FOUND') notFound();
    throw e;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { p } = await load((await params).handle);
  const t = await metaT('Meta.contributor');
  const name = p.name ?? `@${p.handle}`;
  return pageMeta(`/contributors/${p.handle}`, name, p.headline || t('fallback', { name }));
}

export default async function ContributorPage({ params }: { params: Promise<{ handle: string }> }) {
  const { p, projects } = await load((await params).handle);
  const [people, sdgs] = await Promise.all([
    contributorsBySlug(projects.items.map((x) => x.slug)),
    p.sdgInterests.length ? getContainer().services.sdgs.list(ANONYMOUS) : [],
  ]);
  const goal = new Map(sdgs.map((g) => [g.id, g.title]));
  const t = await getTranslations('Contributor');
  const format = await getFormatter();
  const name = p.name ?? `@${p.handle}`;
  const tags = [...p.skills, ...p.interests];
  return (
    <main id="main">
      <OwnerHeader
        eyebrow={t('eyebrow')}
        name={name}
        sub={p.name ? `@${p.handle}` : undefined}
        about={p.headline}
        person
        avatar={p.avatar}
        seed={33}
        stats={[
          ...(projects.shown ? [{ label: t('statProjects'), value: projects.total }] : []),
          { label: t('statContributions'), value: p.contributions.length },
        ]}
        actions={
          <>
            <ShareLink path={`/contributors/${p.handle}`} title={name} label={t('share')} />
            {p.portfolioLinks.map((l) => (
              <a
                key={l.url}
                href={l.url}
                rel="noreferrer nofollow"
                target="_blank"
                className="inline-flex min-h-10 items-center px-2 text-sm font-semibold underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
              >
                {l.label}
              </a>
            ))}
          </>
        }
      />
      <div className="mx-auto grid max-w-7xl gap-x-16 gap-y-14 px-5 pt-12 pb-[var(--section-gap-s)] sm:px-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* The work: what they run, then what they have done, newest first. */}
        <div className="min-w-0 space-y-14">
          {projects.shown && (
            <section aria-labelledby="projects-h" className="space-y-6">
              <h2 id="projects-h" className="text-lg">
                {t('projects')}
              </h2>
              {projects.items.length === 0 ? (
                <EmptyState size="sm" seed={34} title={t('noProjects')} />
              ) : (
                <ul className="grid gap-5 sm:grid-cols-2">
                  {projects.items.map((x) => (
                    <li key={x.slug}>
                      <ProjectCard p={x} contributors={people[x.slug]} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          <section aria-labelledby="work-h" className="space-y-5">
            <div>
              <h2 id="work-h" className="text-lg">
                {t('verified')}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">{t('verifiedHelp')}</p>
            </div>
            {p.contributions.length === 0 ? (
              <EmptyState size="sm" seed={19} title={t('none')} />
            ) : (
              <ol className="divide-y divide-border border-y border-border">
                {p.contributions.map((c) => (
                  <li
                    key={c.id}
                    className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">{c.title}</p>
                      <Link
                        href={`/projects/${c.project.slug}`}
                        className="mt-0.5 inline-block text-sm underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
                      >
                        {c.project.name}
                      </Link>
                    </div>
                    <p className="flex gap-3 text-sm text-muted-foreground tabular-nums">
                      <span>{t(`types.${c.type}`)}</span>
                      <span className="border-l border-border pl-3">
                        {format.dateTime(c.verifiedAt, { dateStyle: 'medium' })}
                      </span>
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Who they are, beside the work. */}
        <aside className="space-y-10 lg:sticky lg:top-24 lg:self-start">
          {p.about && (
            <section aria-labelledby="bio-h">
              <h2 id="bio-h" className="text-base">
                {t('bio')}
              </h2>
              <p className="mt-3 leading-relaxed whitespace-pre-line text-pretty text-ink-2">{p.about}</p>
            </section>
          )}
          {(tags.length > 0 || p.sdgInterests.length > 0) && (
            <section aria-labelledby="about-h">
              <h2 id="about-h" className="text-base">
                {t('about')}
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {tags.map((x) => (
                  <li key={x} className="rounded-control border border-border bg-card px-2.5 py-1 text-sm">
                    {x}
                  </li>
                ))}
                {p.sdgInterests.map((n) => (
                  <li
                    key={`sdg-${n}`}
                    className="rounded-control border border-field px-2.5 py-1 text-sm text-ink-2"
                  >
                    <span className="font-display tabular-nums">{n}</span> {goal.get(n) ?? t('sdg', { n })}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Report targetType="CONTRIBUTOR" targetId={p.handle} />
        </aside>
      </div>
    </main>
  );
}
