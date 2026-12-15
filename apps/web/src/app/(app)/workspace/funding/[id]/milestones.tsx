'use client';

import { fromMinor, toMinor, type Currency } from '@pipeline/contracts';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';

type Review = {
  recommendation: string;
  rationale: string;
  criteria: { criterion: string; met: string; note: string }[];
};
type M = {
  id: string;
  title: string;
  state: string;
  paymentStatus: string;
  allocationMinor: string;
  currency: string;
  acceptanceCriteria: string[];
  evidence: { id: string; note: string; links: string[]; aiReview: Review | null; createdAt: string }[];
  reviews: { decision: string; rationale: string; createdAt: string }[];
  disbursements: {
    id: string;
    amountMinor: string;
    paidOn: string;
    reference: string;
    state: string;
    responseNote: string | null;
  }[];
};
type You = { funder: string | null; funderApprover: boolean; owner: string | null; ownerApprover: boolean };
const input = 'field mt-1.5 w-full font-normal';
const area = 'field mt-1.5 h-auto w-full py-2 font-normal';

export function Milestones({ milestones, you, active }: { milestones: M[]; you: You; active: boolean }) {
  const t = useTranslations('Milestones');
  return (
    <section aria-labelledby="ms-h" className="space-y-4">
      <div className="space-y-1">
        <h2 id="ms-h" className="text-lg font-semibold">
          {t('title')}
        </h2>
        <p className="max-w-[65ch] text-sm text-muted-foreground">{t('help')}</p>
      </div>
      <ol className="divide-y divide-border border-y border-border">
        {milestones.map((m, i) => (
          <li key={m.id} className="grid gap-x-4 gap-y-3 py-5 text-sm sm:grid-cols-[2.5rem_minmax(0,1fr)]">
            <span data-num aria-hidden className="font-display text-signal-text">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-medium text-foreground">{m.title}</p>
                <p data-num className="font-display tabular-nums">
                  {fromMinor(m.allocationMinor, m.currency as Currency)} {m.currency}
                </p>
              </div>
              <ul className="flex flex-wrap gap-2">
                <li className="rounded-control border border-border px-2 py-0.5">{t(`state.${m.state}`)}</li>
                <li className="rounded-control border border-border px-2 py-0.5 text-muted-foreground">
                  {t(`payment.${m.paymentStatus}`)}
                </li>
              </ul>
              <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                {m.acceptanceCriteria.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
              {m.evidence[0] && <Evidence e={m.evidence[0]} />}
              {m.reviews[0] && (
                <p>
                  {t(`decision.${m.reviews[0].decision}`)}: {m.reviews[0].rationale}
                </p>
              )}
              {active && <Actions m={m} you={you} />}
              <Payments m={m} you={you} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Evidence({ e }: { e: M['evidence'][number] }) {
  const t = useTranslations('Milestones');
  return (
    <div className="space-y-2 rounded-card bg-secondary p-3">
      <p className="whitespace-pre-wrap">{e.note}</p>
      {e.links.map((l) => (
        <a
          key={l}
          href={l}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="block break-all underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
        >
          {l}
        </a>
      ))}
      {e.aiReview && (
        <div className="space-y-1 border-t border-border pt-2">
          <p>
            <span className="mr-1 rounded-control border border-border px-1.5 py-0.5 text-xs">
              {t('aiLabel')}
            </span>
            {t(`rec.${e.aiReview.recommendation}`)}: {e.aiReview.rationale}
          </p>
          <ul className="space-y-0.5">
            {e.aiReview.criteria.map((c, i) => (
              <li key={i} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
                <span
                  className={
                    c.met === 'yes'
                      ? 'text-signal-text'
                      : c.met === 'no'
                        ? 'text-warn'
                        : 'text-muted-foreground'
                  }
                >
                  {t(`met.${c.met}`)}
                </span>
                <span>
                  {c.criterion} {c.note && <span className="text-muted-foreground">({c.note})</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Actions({ m, you }: { m: M; you: You }) {
  const t = useTranslations('Milestones');
  const { run, busy, error } = useAction();
  const [note, setNote] = useState('');
  const [links, setLinks] = useState('');
  const [rationale, setRationale] = useState('');
  return (
    <div className="space-y-3">
      {you.owner && m.state === 'PLANNED' && (
        <Button
          disabled={busy}
          onClick={() => run(() => api(`/api/v1/milestones/${m.id}/start`, { method: 'POST' }))}
        >
          {t('start')}
        </Button>
      )}
      {you.owner && (m.state === 'IN_PROGRESS' || m.state === 'CHANGES_REQUESTED') && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() =>
              api(`/api/v1/milestones/${m.id}/evidence`, {
                method: 'POST',
                body: { note, links: links.split(/\s+/).filter(Boolean), contributionIds: [] },
              }),
            );
          }}
        >
          <label className="block font-medium">
            {t('evidenceNote')}
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className={area} />
          </label>
          <label className="block font-medium">
            {t('evidenceLinks')}
            <textarea value={links} onChange={(e) => setLinks(e.target.value)} rows={2} className={area} />
          </label>
          <Button type="submit" disabled={busy}>
            {t('submit')}
          </Button>
        </form>
      )}
      {m.state === 'EVIDENCE_SUBMITTED' && <p className="text-muted-foreground">{t('preparing')}</p>}
      {you.funderApprover && m.state === 'UNDER_REVIEW' && (
        <div className="space-y-3">
          <label className="block font-medium">
            {t('rationale')}
            <textarea
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              rows={2}
              className={area}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {(['APPROVED', 'CHANGES_REQUESTED'] as const).map((decision) => (
              <Button
                key={decision}
                variant={decision === 'APPROVED' ? 'default' : 'outline'}
                disabled={busy || rationale.trim().length < 10}
                onClick={() =>
                  run(() =>
                    api(`/api/v1/milestones/${m.id}/review`, {
                      method: 'POST',
                      body: { decision, rationale },
                    }),
                  )
                }
              >
                {t(`do.${decision}`)}
              </Button>
            ))}
          </div>
        </div>
      )}
      <FormError code={error} />
    </div>
  );
}

function Payments({ m, you }: { m: M; you: You }) {
  const t = useTranslations('Milestones');
  const { run, busy, error } = useAction();
  const [amount, setAmount] = useState('');
  const [paidOn, setPaidOn] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const minor = toMinor(amount, m.currency as Currency);
  return (
    <div className="space-y-2 border-t border-border pt-3">
      <p className="font-medium">{t('payments')}</p>
      {m.disbursements.map((d) => (
        <div key={d.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {fromMinor(d.amountMinor, m.currency as Currency)} {m.currency} · {d.paidOn.slice(0, 10)} ·{' '}
          {d.reference} · {t(`payment.${d.state}`)}
          {d.responseNote && ` (${d.responseNote})`}
          {you.ownerApprover && d.state === 'RECORDED' && (
            <span className="ml-2 inline-flex items-center gap-1">
              <input
                aria-label={t('disputeNote')}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('disputeNote')}
                className="field h-8"
              />
              <Button
                size="sm"
                disabled={busy}
                onClick={() =>
                  run(() =>
                    api(`/api/v1/disbursements/${d.id}/response`, {
                      method: 'POST',
                      body: { confirm: true },
                    }),
                  )
                }
              >
                {t('confirm')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy || !note.trim()}
                onClick={() =>
                  run(() =>
                    api(`/api/v1/disbursements/${d.id}/response`, {
                      method: 'POST',
                      body: { confirm: false, note },
                    }),
                  )
                }
              >
                {t('dispute')}
              </Button>
            </span>
          )}
        </div>
      ))}
      {you.funder && (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (minor)
              void run(() =>
                api(`/api/v1/milestones/${m.id}/disbursements`, {
                  method: 'POST',
                  body: { amountMinor: minor, paidOn, reference },
                }),
              );
          }}
        >
          <label>
            {t('amount', { currency: m.currency })}
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={input}
            />
          </label>
          <label>
            {t('paidOn')}
            <input type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} className={input} />
          </label>
          <label>
            {t('reference')}
            <input value={reference} onChange={(e) => setReference(e.target.value)} className={input} />
          </label>
          <Button type="submit" className="h-10" disabled={busy || !minor || !paidOn || !reference.trim()}>
            {t('record')}
          </Button>
        </form>
      )}
      <FormError code={error} />
    </div>
  );
}
