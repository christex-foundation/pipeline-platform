import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Wordmark } from './brand/wordmark';

// Raydr's own source code (public). Update if the repository moves.
export const REPO = 'https://github.com/saidubundukamara/pipeline-platform';

export async function SiteFooter() {
  const t = await getTranslations('Footer');
  const cols = [
    {
      title: t('product'),
      links: [
        ['/explore', t('explore')],
        ['/tasks', t('tasks')],
        ['/tour', t('tour')],
        ['/workspace/projects/new', t('register')],
      ],
    },
    {
      title: t('about'),
      links: [
        ['/about', t('aboutPipeline')],
        ['/digital-public-goods', t('dpg')],
        ['/compliance', t('compliance')],
        ['/guidelines', t('guidelines')],
        [REPO, t('source')],
      ],
    },
    {
      title: t('legal'),
      links: [
        ['/privacy', t('privacy')],
        ['/terms', t('terms')],
        ['/cookies', t('cookies')],
        ['/dpa', t('dpa')],
      ],
    },
  ] as const;
  return (
    // A mast on indigo: the wordmark large over the links. A page that already ends on indigo (data-flush) meets it
    // edge to edge.
    <footer className="night mt-24 border-t border-border [#main:has(>main>[data-flush]:last-child)+&]:mt-0">
      <div className="mx-auto max-w-7xl px-5 pt-16 sm:px-8">
        <Wordmark animated className="h-8 w-auto text-foreground sm:h-11" />
        <p className="mt-5 max-w-[40ch] text-ink-2">{t('blurb')}</p>
      </div>
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 sm:grid-cols-3">
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="font-body text-sm font-semibold tracking-normal">{c.title}</h2>
            <ul className="mt-3 text-sm text-ink-2">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  {href.startsWith('http') ? (
                    <a
                      href={href}
                      rel="noopener noreferrer"
                      target="_blank"
                      className="inline-flex min-h-9 items-center hover:text-foreground hover:underline hover:decoration-signal hover:underline-offset-4"
                    >
                      {label}
                    </a>
                  ) : (
                    <Link
                      href={href}
                      className="inline-flex min-h-9 items-center hover:text-foreground hover:underline hover:decoration-signal hover:underline-offset-4"
                    >
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 border-t border-border px-5 py-5 text-sm text-ink-3 sm:px-8">
        <p>{t('owner')}</p>
        <p>{t('notCertified')}</p>
      </div>
    </footer>
  );
}
