'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';

export function AppealForm({ actionId }: { actionId: string }) {
  const t = useTranslations('Appeal');
  const { run, busy, error } = useAction();
  const [text, setText] = useState('');
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() =>
          api(`/api/v1/moderation-actions/${actionId}/appeal`, { method: 'POST', body: { text } }),
        );
      }}
    >
      <label htmlFor="appeal" className="block text-sm font-medium">
        {t('explain')}
      </label>
      <textarea
        id="appeal"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        maxLength={4000}
        className="field h-auto w-full py-2"
      />
      <FormError code={error} />
      <Button type="submit" size="lg" disabled={busy || text.trim().length < 20}>
        {t('send')}
      </Button>
    </form>
  );
}
