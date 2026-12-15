'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';

type V = {
  id: string;
  state: string;
  legalName: string;
  emailVerifiedAt: string | null;
  decisionReason: string | null;
  createdAt: string;
};

export function Verification({
  orgId,
  history,
  website,
}: {
  orgId: string;
  history: V[];
  website: string | null;
}) {
  const t = useTranslations('OrgVerification');
  const { run, busy, error } = useAction();
  const [f, setF] = useState({
    legalName: '',
    registrationCountry: '',
    registrationNumber: '',
    website: website ?? '',
    officialEmail: '',
    documents: '',
    contactName: '',
  });
  const [sent, setSent] = useState(false);
  const field = (k: keyof typeof f, type = 'text') => (
    <label className="block space-y-1.5 text-sm font-medium">
      <span className="block">{t(`fields.${k}`)}</span>
      {k === 'documents' ? (
        <textarea
          value={f[k]}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
          rows={3}
          className="field h-auto w-full py-2 font-normal"
        />
      ) : (
        <input
          type={type}
          value={f[k]}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
          className="field w-full font-normal"
        />
      )}
    </label>
  );
  const latest = history[0];
  return (
    <section
      aria-labelledby="verify-h"
      className="space-y-5 rounded-card border border-border bg-card p-5 sm:p-7"
    >
      <div className="space-y-1">
        <h2 id="verify-h" className="text-lg font-semibold">
          {t('title')}
        </h2>
        <p className="max-w-[65ch] text-sm text-muted-foreground">{t('why')}</p>
      </div>
      {latest && (
        <p
          className={`rounded-card border p-3 text-sm ${latest.state === 'VERIFIED' ? 'border-border' : 'border-warn/40 bg-warn/8'}`}
        >
          {t(`state.${latest.state}`)}
          {latest.state === 'PENDING' && !latest.emailVerifiedAt && (
            <span className="block text-muted-foreground">{t('checkEmail')}</span>
          )}
          {latest.decisionReason && (
            <span className="block text-muted-foreground">{latest.decisionReason}</span>
          )}
        </p>
      )}
      {sent ? (
        <p role="status" className="text-sm text-success">
          {t('sent')}
        </p>
      ) : (
        <form
          className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const body = {
              ...f,
              registrationNumber: f.registrationNumber || undefined,
              documents: f.documents.split(/\s+/).filter(Boolean),
            };
            if (await run(() => api(`/api/v1/orgs/${orgId}/verification`, { method: 'POST', body })))
              setSent(true);
          }}
        >
          {field('legalName')}
          {field('registrationCountry')}
          {field('registrationNumber')}
          {field('website', 'url')}
          {field('officialEmail', 'email')}
          {field('contactName')}
          <div className="sm:col-span-2">{field('documents')}</div>
          <div className="space-y-3 sm:col-span-2">
            <FormError code={error} />
            <Button type="submit" disabled={busy}>
              {latest ? t('resubmit') : t('submit')}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
