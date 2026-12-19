import { DomainError } from '@pipeline/domain';
import { Suspense } from 'react';
import { ExternalLink } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { NavLinks } from '@/components/nav-links';
import { ProjectState } from '@/components/project-state';
import { ShareLink } from '@/components/share-link';
import { buttonVariants } from '@/components/ui/button';
import { requireUser } from '@/server/actor';
import { getContainer } from '@/server/container';
import { AssistantDock } from './assistant/dock';
import { ProjectWorkspaceTour } from './project-workspace-tour';
import { claimProjectTour } from '../../actions';

/** Every project page shares the name, the state and the tabs, so the owner always knows where they are. */
export default async function ProjectLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const actor = await requireUser(`/workspace/projects/${id}`);
  const t = await getTranslations('Project');
  let project;
  try {
    project = await getContainer().services.projects.getForOwner(actor, id);
  } catch (e) {
    if (e instanceof DomainError && e.code === 'project.not_found') notFound();
    throw e;
  }
  const base = `/workspace/projects/${id}`;
  const live = project.state === 'APPROVED' || project.state === 'SUSPENDED';
  const approved = project.state === 'APPROVED';
  const isPublic = approved && project.visibility === 'PUBLIC';
  // Ordered by the owner's path: see the gaps, close them, then prepare the application.
  const tabs = [
    { href: base, label: t('overview'), exact: true },
    ...(live
      ? [
          { href: `${base}/roadmap`, label: t('roadmap') },
          ...(approved && project.dpgIntent
            ? [{ href: `${base}/application`, label: t('application') }]
            : []),
          ...(approved
            ? [
                { href: `${base}/showcase`, label: t('showcase') },
                { href: `${base}/updates`, label: t('updates') },
                { href: `${base}/rewards`, label: t('rewards') },
              ]
            : []),
        ]
      : []),
    { href: `${base}/settings`, label: t('settings') },
  ];

  return (
    <main className={`space-y-8 ${live ? 'pb-20' : ''}`}>
      <header className="animate-rise space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl font-medium tracking-[-0.02em] text-balance sm:text-3xl">
              {project.name}
            </h1>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <ProjectState state={project.state} />
              {isPublic && <span>{t('publicTitle')}</span>}
            </p>
          </div>
          {/* The public page sits with the name, not as a card between the tabs and the work. */}
          <div className="flex flex-wrap items-center gap-2">
            <Suspense fallback={null}>
              <ProjectWorkspaceTour
                claim={claimProjectTour.bind(null, id)}
                draft={project.state === 'DRAFT'}
                tabPaths={tabs.map(({ href }) => href)}
                base={base}
              />
            </Suspense>
            {isPublic && (
              <>
                <a href={`/projects/${project.slug}`} className={buttonVariants({ variant: 'ghost' })}>
                  {t('publicView')}
                  <ExternalLink aria-hidden data-icon="inline-end" />
                </a>
                <ShareLink path={`/projects/${project.slug}`} title={project.name} />
              </>
            )}
          </div>
        </div>
        <nav data-project-tour="navigation" aria-label={t('sections')} className="border-b border-border">
          <NavLinks offset={-1} items={tabs} />
        </nav>
      </header>
      {children}
      {/* The assistant floats over every tab of a live project, so a question never means leaving the page. */}
      {live && <AssistantDock projectId={id} />}
    </main>
  );
}
