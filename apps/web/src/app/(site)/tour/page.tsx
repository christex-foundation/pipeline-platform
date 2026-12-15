import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { buttonVariants } from '@/components/ui/button';
import { Walkthrough } from './walkthrough';
import { ROLES, SHOTS } from './shots';
import { staticMeta } from '@/lib/seo';

export const generateMetadata = () => staticMeta('tour', '/tour');

const shell = 'mx-auto max-w-7xl px-5 sm:px-8';

export default async function TourPage() {
  const [t, home] = await Promise.all([getTranslations('Pages.tour'), getTranslations('Home')]);
  return (
    <main>
      <header className={`${shell} pt-16 pb-10 sm:pt-24`}>
        <h1 className="animate-rise max-w-[18ch] text-[length:var(--text-display-s)] leading-[1.04]">
          {t('title')}
        </h1>
        <div className="mt-8 grid animate-rise gap-x-12 gap-y-6 [animation-delay:60ms] lg:grid-cols-12 lg:items-end">
          <p className="lead text-muted-foreground lg:col-span-6">{t('lede')}</p>
          {/* Jump to a role's chapter of the walkthrough. */}
          <nav aria-label={t('rolesNav')} className="lg:col-span-6 lg:justify-self-end">
            <ul className="flex flex-wrap gap-2">
              {ROLES.map((r) => (
                <li key={r}>
                  <a href={`#tour-${r}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                    {t(`roles.${r}`)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <div className={`${shell} border-t border-border`}>
        <Walkthrough
          roles={ROLES.map((r) => ({ id: r, label: t(`roles.${r}`) }))}
          shots={SHOTS.map((s) => ({ ...s, title: t(`shots.${s.key}.t`), body: t(`shots.${s.key}.b`) }))}
          labels={{
            demo: t('demo'),
            open: t('open'),
            close: t('close'),
            prev: t('prev'),
            next: t('next'),
            of: t.raw('of') as string,
          }}
        />
      </div>

      <section aria-labelledby="tour-end-h" className="border-t border-border bg-card">
        <div className={`${shell} py-[var(--section-gap)]`}>
          <h2 id="tour-end-h" className="text-[length:var(--text-section)] leading-[1.05]">
            {t('endTitle')}
          </h2>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/workspace/projects/new" prefetch={false} className={buttonVariants({ size: 'xl' })}>
              {home('register')}
            </Link>
            <Link href="/tasks" className={buttonVariants({ size: 'xl', variant: 'outline' })}>
              {t('endTasks')}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
