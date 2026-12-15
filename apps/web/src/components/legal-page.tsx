import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from './page-header';

const DOCS = [
  ['/privacy', 'privacy'],
  ['/terms', 'terms'],
  ['/cookies', 'cookies'],
  ['/dpa', 'dpa'],
  ['/guidelines', 'guidelines'],
] as const;

type Section = { id?: string; t?: string; b: string };

/**
 * A policy document: header with its draft line, then on wide screens a sticky column with the other policies and
 * this page's contents beside a reading column. Titled sections get anchor ids; untitled ones read as numbered clauses.
 */
export async function LegalPage({
  path,
  title,
  lede,
  note,
  table,
  sections,
  seed = 70,
}: {
  /** This page's URL, marked current in the policy list. */
  path: (typeof DOCS)[number][0];
  title: string;
  lede?: string;
  note: string;
  table?: { id: string; caption: string; head: string[]; rows: string[][]; footnote?: string };
  sections: Section[];
  /** Seed for the Morse pattern in the header. */
  seed?: number;
}) {
  const tf = await getTranslations('Footer');
  const tp = await getTranslations('Pages');
  const toc = [
    ...(table ? [{ id: table.id, t: table.caption }] : []),
    ...sections.filter((s): s is Section & { id: string; t: string } => !!s.id && !!s.t),
  ];
  const heading = 'scroll-mt-24 text-xl font-medium';
  const anchor = 'underline-offset-4 decoration-signal decoration-2 hover:underline';
  return (
    <main>
      <PageHeader title={title} lede={lede} note={note} pip={{ seed }} />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 space-y-10 text-sm">
            <nav aria-label={tf('legal')}>
              <p className="font-medium">{tf('legal')}</p>
              <ul className="mt-3 border-l border-border">
                {DOCS.map(([href, k]) => {
                  const here = href === path;
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={here ? 'page' : undefined}
                        className={`-ml-px flex min-h-9 items-center border-l-2 pl-4 transition-colors duration-(--dur-micro) ${here ? 'border-signal text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                      >
                        {tf(k)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            {toc.length > 1 && (
              <nav aria-label={tp('onThisPage')}>
                <p className="font-medium">{tp('onThisPage')}</p>
                <ol className="mt-3 space-y-2 text-muted-foreground">
                  {toc.map((s) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`} className="hover:text-foreground">
                        {s.t}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
          </div>
        </aside>

        <div className="min-w-0 space-y-14 lg:col-span-9 lg:max-w-[46rem]">
          {table && (
            <section aria-labelledby={table.id}>
              <h2 id={table.id} className={heading}>
                <a href={`#${table.id}`} className={anchor}>
                  {table.caption}
                </a>
              </h2>
              <div className="mt-5 overflow-x-auto rounded-card border border-border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-card text-muted-foreground">
                    <tr>
                      {table.head.map((h) => (
                        <th key={h} scope="col" className="px-4 py-3 font-normal">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {table.rows.map(([first, ...rest]) => (
                      <tr key={first}>
                        <th scope="row" className="px-4 py-3 align-top font-medium break-words">
                          {first}
                        </th>
                        {rest.map((c, i) => (
                          <td key={i} className="px-4 py-3 align-top text-ink-2">
                            {c}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {table.footnote && <p className="mt-3 text-sm text-muted-foreground">{table.footnote}</p>}
            </section>
          )}

          <ol className="space-y-12">
            {sections.map((s, i) => (
              <li
                key={s.id ?? i}
                className="grid grid-cols-[2.25rem_1fr] gap-x-4 border-t border-border pt-6 sm:grid-cols-[3rem_1fr]"
              >
                <span aria-hidden className="text-sm text-muted-foreground" data-num>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  {s.t && s.id && (
                    <h2 id={s.id} className={`${heading} mb-3`}>
                      <a href={`#${s.id}`} className={anchor}>
                        {s.t}
                      </a>
                    </h2>
                  )}
                  <p className="max-w-[65ch] text-base leading-7 text-ink-2">{s.b}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </main>
  );
}
