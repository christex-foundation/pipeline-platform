import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/server/actor';
import { getContainer } from '@/server/container';
import { NewProjectForm } from './form';

export default async function NewProject() {
  const t = await getTranslations('Workspace');
  const orgs = (
    await getContainer().services.organizations.listMine(await requireUser('/workspace/projects/new'))
  ).filter((m) => m.role === 'OWNER' || m.role === 'ADMIN');
  return (
    <main className="space-y-8">
      <header className="animate-rise space-y-2">
        <h1 className="text-2xl font-medium tracking-[-0.02em] sm:text-3xl">{t('newProject')}</h1>
        <p className="max-w-[60ch] text-muted-foreground">{t('newProjectHelp')}</p>
      </header>
      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_18rem] lg:grid-cols-[minmax(0,36rem)_20rem] lg:gap-16">
        <NewProjectForm orgs={orgs.map((m) => ({ id: m.org.id, name: m.org.name }))} />
        <section aria-labelledby="after-h" className="space-y-4 md:border-l md:border-border md:pl-8">
          <h2 id="after-h" className="text-lg font-medium">
            {t('afterTitle')}
          </h2>
          <ol className="space-y-3 text-sm">
            {(['basics', 'purpose', 'repository', 'attestation', 'review'] as const).map((k, i) => (
              <li key={k} className="flex gap-3">
                <span
                  aria-hidden
                  className="flex size-6 shrink-0 items-center justify-center rounded-full border border-field font-heading text-xs tabular-nums"
                >
                  {i + 1}
                </span>
                <span className="pt-0.5 text-muted-foreground">{t(`after.${k}`)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
