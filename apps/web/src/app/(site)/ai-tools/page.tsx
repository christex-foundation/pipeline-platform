import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/page-header';
import { REPO } from '@/components/site-footer';
import { siteUrl, staticMeta } from '@/lib/seo';

export const generateMetadata = () => staticMeta('aiTools', '/ai-tools');

const shell = 'mx-auto max-w-7xl px-5 sm:px-8';
const link =
  'font-semibold underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current';
const code = 'block overflow-x-auto rounded-card border border-border bg-card p-4 font-mono text-sm';
const STEPS = ['token', 'connect', 'ask'] as const;
const GROUPS = {
  public: ['search_open_tasks', 'get_project', 'get_task'],
  contributor: ['my_recommended_tasks', 'my_assignments'],
  owner: [
    'my_projects',
    'get_readiness',
    'get_stages',
    'get_roadmap',
    'get_application_status',
    'pending_requests',
    'project_activity',
  ],
  write: [
    'create_milestone',
    'update_milestone',
    'create_task',
    'update_task',
    'set_task_state',
    'merge_duplicate_task',
    'publish_task_issue',
    'rerun_assessment',
    'sync_repository',
  ],
} as const;

/** How to connect an AI tool to the Raydr MCP server (#148). */
export default async function AiToolsPage() {
  const t = await getTranslations('Pages.aiTools');
  const url = new URL('/api/mcp', siteUrl()).href;
  const claudeCode = `claude mcp add --transport http raydr ${url} \\\n  --header "Authorization: Bearer raydr_your_token"`;
  const config = JSON.stringify(
    { mcpServers: { raydr: { url, headers: { Authorization: 'Bearer raydr_your_token' } } } },
    null,
    2,
  );
  return (
    <main className="sections">
      <PageHeader title={t('title')} lede={t('lede')} pip={{ seed: 33 }} />

      <section aria-labelledby="steps-h" className={`${shell} py-[var(--section-gap-s)]`}>
        <h2 id="steps-h">{t('stepsTitle')}</h2>
        <ol className="mt-10 grid gap-x-8 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s} className="border-t-2 border-foreground py-6">
              <span className="text-signal-text" data-num aria-hidden>
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-2 text-lg font-medium">{t(`steps.${s}.t`)}</h3>
              <p className="mt-3 text-ink-2">
                {t.rich(`steps.${s}.b`, {
                  account: (c) => (
                    <Link href="/account#tokens-h" className={link}>
                      {c}
                    </Link>
                  ),
                })}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="connect-h"
        className={`${shell} max-w-4xl space-y-6 pb-[var(--section-gap-s)]`}
      >
        <h2 id="connect-h">{t('connectTitle')}</h2>
        <h3 className="text-lg font-medium">{t('claudeCode')}</h3>
        <pre className={code}>{claudeCode}</pre>
        <h3 className="text-lg font-medium">{t('otherTools')}</h3>
        <p className="text-ink-2">{t('otherToolsBody')}</p>
        <pre className={code}>{config}</pre>
        <p className="text-ink-2">{t('noToken')}</p>
      </section>

      <section aria-labelledby="tools-h" className="night">
        <div className={`${shell} py-[var(--section-gap-s)]`}>
          <h2 id="tools-h">{t('toolsTitle')}</h2>
          <div className="mt-12 grid gap-x-16 gap-y-12 md:grid-cols-2">
            {Object.entries(GROUPS).map(([g, tools]) => (
              <div key={g}>
                <h3 className="text-xl font-medium">{t(`groups.${g}.t`)}</h3>
                <p className="mt-2 text-ink-2">{t(`groups.${g}.b`)}</p>
                <ul className="mt-4 divide-y divide-border border-y border-border">
                  {tools.map((name) => (
                    <li key={name} className="py-3">
                      <code className="font-mono text-sm">{name}</code>
                      <span className="block text-ink-2">{t(`tools.${name}`)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="skills-h" className={`${shell} max-w-4xl pt-[var(--section-gap-s)]`}>
        <h2 id="skills-h">{t('skillsTitle')}</h2>
        <p className="mt-6 text-ink-2">
          {t.rich('skillsBody', {
            repo: (c) => (
              <a href={`${REPO}/tree/main/skills`} className={link}>
                {c}
              </a>
            ),
          })}
        </p>
      </section>

      <section aria-labelledby="limits-h" className={`${shell} max-w-4xl py-[var(--section-gap-s)]`}>
        <h2 id="limits-h">{t('limitsTitle')}</h2>
        <ul className="mt-6 list-disc space-y-3 pl-5 text-ink-2">
          {(['never', 'data', 'revoke'] as const).map((k) => (
            <li key={k}>{t(`limits.${k}`)}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
