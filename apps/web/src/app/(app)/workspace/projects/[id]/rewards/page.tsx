import { fromMinor, type Currency } from '@pipeline/contracts';
import { DomainError } from '@pipeline/domain';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/server/actor';
import { getContainer } from '@/server/container';
import { Budget, CommitmentActions, ProposeReward } from './forms';
import { EmptyState } from '@/components/empty-state';

export default async function RewardsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireUser(`/workspace/projects/${id}/rewards`);
  const t = await getTranslations('Rewards');
  const s = getContainer().services;
  let data;
  try {
    data = await s.rewards.overview(actor, id);
  } catch (e) {
    if (e instanceof DomainError && e.code === 'project.not_found') notFound();
    throw e;
  }
  const [{ tasks }, proposals] = await Promise.all([
    s.tasks.list(actor, id),
    s.funding.listForProject(actor, id),
  ]);
  const milestones = (
    await Promise.all(
      proposals
        .filter((p) => p.state === 'ACTIVE')
        .map((p) => s.milestones.list(actor, p.id).catch(() => [])),
    )
  )
    .flat()
    .map((m) => ({ id: m.id, title: m.title, currency: m.currency }));
  const open = tasks
    .filter((x) => x.state !== 'CLOSED' && x.state !== 'ACCEPTED' && x.state !== 'PROPOSED')
    .map((x) => ({ id: x.id, title: x.title }));
  const titleOf = (taskId: string) => tasks.find((x) => x.id === taskId)?.title ?? taskId;
  const sp = data.sponsorship;
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-10">
        <header data-project-tour="rewards-intro" className="space-y-1">
          <h2 className="text-xl font-medium">{t('title')}</h2>
          <p className="max-w-[70ch] text-sm text-muted-foreground">{t('label')}</p>
        </header>

        <div data-project-tour="rewards-propose">
          <ProposeReward
            tasks={open}
            milestones={milestones}
            sponsorship={sp.enabled}
            sponsorCurrency={sp.currency}
          />
        </div>

        <section data-project-tour="rewards-commitments" aria-labelledby="c-h" className="space-y-4">
          <h3 id="c-h" className="text-lg font-medium">
            {t('commitments')}
          </h3>
          {data.commitments.length === 0 ? (
            <EmptyState size="sm" seed={29} title={t('none')} />
          ) : (
            <ul className="divide-y divide-border border-y border-border">
              {data.commitments.map((c) => (
                <li key={c.id} className="space-y-1 py-4 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="font-medium">{titleOf(c.taskId)}</p>
                    <p className="font-heading tabular-nums" data-num>
                      {fromMinor(c.amountMinor, c.currency as Currency)} {c.currency}
                    </p>
                  </div>
                  <p className="text-muted-foreground">
                    {t(`state.${c.state}`)}, {t(`source.${c.source}`)}
                    {c.note && `: ${c.note}`}
                  </p>
                  <p className="text-xs text-muted-foreground">{c.label}</p>
                  <CommitmentActions id={c.id} state={c.state} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside aria-labelledby="sp-h" className="space-y-3 text-sm lg:border-l lg:border-border lg:pl-8">
        <h3 id="sp-h" className="text-lg font-medium">
          {t('sponsorship')}
        </h3>
        {sp.enabled ? (
          <>
            <p>
              {sp.budgetMinor && sp.currency
                ? t('budgetUsed', {
                    used: fromMinor(sp.committedMinor, sp.currency as Currency),
                    budget: fromMinor(sp.budgetMinor, sp.currency as Currency),
                    currency: sp.currency,
                  })
                : t('noBudget')}
            </p>
            <Budget projectId={id} currency={sp.currency} />
          </>
        ) : (
          <p className="text-muted-foreground">{t('sponsorshipOff')}</p>
        )}
      </aside>
    </div>
  );
}
