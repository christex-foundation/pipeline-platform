import { fromMinor, type Currency } from '@pipeline/contracts';
import { DomainError } from '@pipeline/domain';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations } from 'next-intl/server';
import { requireUser } from '@/server/actor';
import { getContainer } from '@/server/container';
import { VersionDiff } from './diff';
import { CancelFunding, Decisions, Editor } from './forms';
import { Milestones } from './milestones';

const STEPS = ['INTEREST', 'PROPOSED', 'NEGOTIATING', 'AGREED', 'ACTIVE', 'COMPLETED'] as const;

export default async function FundingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireUser(`/workspace/funding/${id}`);
  const t = await getTranslations('Funding');
  const format = await getFormatter();
  let f;
  try {
    f = await getContainer().services.funding.get(actor, id);
  } catch (e) {
    if (e instanceof DomainError && e.code === 'funding.not_found') notFound();
    throw e;
  }
  const latest = f.agreements[0];
  const milestones = ['ACTIVE', 'COMPLETED'].includes(f.state)
    ? await getContainer().services.milestones.list(actor, id)
    : [];
  const open = ['INTEREST', 'PROPOSED', 'NEGOTIATING', 'AGREED', 'ACTIVE'].includes(f.state);
  const amount = (minor: string, c: string) => `${fromMinor(minor, c as Currency)} ${c}`;
  const step = STEPS.indexOf(f.state as (typeof STEPS)[number]);

  type Agreement = (typeof f.agreements)[number];
  const version = (a: Agreement) => (
    <section key={a.id} aria-labelledby={`v${a.version}`} className="space-y-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={`v${a.version}`} className="flex items-center gap-2 text-base font-semibold">
          {t('version', { v: a.version })}
          {a.id === f.activeAgreementId && (
            <span className="rounded-control bg-primary px-1.5 text-xs text-primary-foreground">
              {t('active')}
            </span>
          )}
          {a === latest && a.id !== f.activeAgreementId && (
            <span className="rounded-control border border-border px-1.5 text-xs font-normal">
              {t('latest')}
            </span>
          )}
        </h3>
        <p className="text-muted-foreground">
          {format.dateTime(new Date(a.createdAt), { dateStyle: 'medium', timeStyle: 'short' })}
          <span className="ml-3">
            {t('hash')} <code>{a.contentHash.slice(0, 12)}</code>
          </span>
        </p>
      </div>
      <p data-num className="font-display text-xl">
        {t('total', { amount: amount(a.totalMinor, a.currency) })}
      </p>
      {a.terms && <p className="max-w-[65ch] whitespace-pre-wrap">{a.terms}</p>}
      <ol className="divide-y divide-border border-y border-border">
        {a.milestones.map((m, i) => (
          <li key={i} className="grid gap-x-4 py-3 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto]">
            <span data-num aria-hidden className="font-display text-signal-text">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="min-w-0">
              <p className="font-medium">
                {m.title}
                {m.public && (
                  <span className="ml-2 font-normal text-muted-foreground">({t('publicMilestone')})</span>
                )}
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
                {m.acceptanceCriteria.map((c, j) => (
                  <li key={j}>{c}</li>
                ))}
              </ul>
            </div>
            <p data-num className="font-display tabular-nums">
              {amount(m.allocationMinor, a.currency)}
            </p>
          </li>
        ))}
      </ol>
      <p>
        <span className="text-muted-foreground">{t('approvals')}: </span>
        {a.approvals.length ? a.approvals.map((x) => t(`party.${x.party}`)).join(', ') : t('none')}
      </p>
    </section>
  );

  return (
    <main id="main" className="max-w-6xl">
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="text-2xl font-semibold sm:text-3xl">
          <Link
            href={`/projects/${f.project.slug}`}
            className="underline decoration-signal decoration-2 underline-offset-[6px] hover:decoration-current"
          >
            {f.project.name}
          </Link>
        </h1>
        <p className="text-muted-foreground">{t('from', { funder: f.funderOrg.name })}</p>
      </header>

      <div className="grid gap-x-12 gap-y-10 pt-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <aside
          aria-label={t('progress')}
          className="order-last space-y-6 lg:order-none lg:col-start-2 lg:row-start-1"
        >
          <div className="space-y-3">
            <h2 className="font-sans text-sm font-medium text-muted-foreground">{t('progress')}</h2>
            {f.state === 'CANCELLED' ? (
              <p className="font-medium text-destructive">{t('state.CANCELLED')}</p>
            ) : (
              <ol className="space-y-2.5 text-sm">
                {STEPS.map((s, i) => (
                  <li
                    key={s}
                    aria-current={i === step ? 'step' : undefined}
                    className={`flex items-center gap-3 ${i === step ? 'font-medium text-foreground' : i < step ? 'text-ink-2' : 'text-muted-foreground'}`}
                  >
                    <span
                      aria-hidden
                      className={`size-2.5 shrink-0 rounded-full ${i <= step ? 'bg-primary' : 'border border-field'} ${i === step ? 'ring-4 ring-primary/25' : ''}`}
                    />
                    {t(`state.${s}`)}
                  </li>
                ))}
              </ol>
            )}
            {f.cancelReason && <p className="text-sm">{t('cancelled', { reason: f.cancelReason })}</p>}
          </div>
          <p role="note" className="rounded-card border border-warn/40 bg-warn/8 p-3 text-sm">
            {t('notPayment')}
          </p>
          {f.notes && <p className="text-sm whitespace-pre-wrap text-ink-2">{f.notes}</p>}
        </aside>

        <div className="min-w-0 space-y-10 lg:col-start-1 lg:row-start-1">
          {open && f.you && (latest || !f.you.funder) && (
            <Decisions
              id={id}
              you={f.you}
              latest={
                latest
                  ? {
                      version: latest.version,
                      contentHash: latest.contentHash,
                      approvals: latest.approvals.map((a) => a.party),
                    }
                  : null
              }
              canActivate={!!latest && latest.approvals.length === 2 && latest.id !== f.activeAgreementId}
            />
          )}

          {milestones.length > 0 && f.you && (
            <Milestones
              milestones={JSON.parse(JSON.stringify(milestones))}
              you={f.you}
              active={f.state === 'ACTIVE'}
            />
          )}

          {latest && (
            <section aria-labelledby="agreement-h" className="space-y-5">
              <h2 id="agreement-h" className="text-lg font-semibold">
                {t('agreement')}
              </h2>
              {version(latest)}
              {f.agreements.length > 1 && (
                <details className="group">
                  <summary className="cursor-pointer text-sm font-medium underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current">
                    {t('earlier', { n: f.agreements.length - 1 })}
                  </summary>
                  <div className="mt-5 space-y-6">
                    {f.agreements.slice(0, -1).map((a, i) => (
                      <VersionDiff key={`d${a.id}`} prev={f.agreements[i + 1]!} next={a} />
                    ))}
                    <div className="space-y-8 divide-y divide-border">
                      {f.agreements.slice(1).map((a) => (
                        <div key={a.id} className="pt-8 first:pt-0">
                          {version(a)}
                        </div>
                      ))}
                    </div>
                  </div>
                </details>
              )}
            </section>
          )}

          {open && f.you && (f.state === 'INTEREST' ? !!f.you.funder : true) && (
            <Editor
              id={id}
              mode={f.state === 'INTEREST' ? 'propose' : 'revise'}
              initial={
                latest
                  ? {
                      terms: latest.terms,
                      currency: latest.currency,
                      totalMinor: latest.totalMinor,
                      milestones: latest.milestones.map((m) => ({ ...m })),
                    }
                  : null
              }
            />
          )}

          {open && f.you && <CancelFunding id={id} />}
        </div>
      </div>
    </main>
  );
}
