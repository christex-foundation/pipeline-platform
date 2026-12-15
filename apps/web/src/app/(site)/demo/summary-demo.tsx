'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useState } from 'react';
import { MorsePattern } from '@/components/brand/morse-pattern';
import { Button } from '@/components/ui/button';

type Job = { id: string; status: string; attempts: number; result: unknown; error: string | null };

export function SummaryDemo() {
  const t = useTranslations('Demo');
  const textId = useId();
  const [text, setText] = useState('');
  const [jobId, setJobId] = useState<string | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;
    const poll = async () => {
      const res = await fetch(`/api/v1/jobs/${jobId}`);
      if (!cancelled && res.ok) setJob(await res.json());
    };
    void poll();
    const timer = setInterval(poll, 1000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [jobId]);

  async function submit() {
    setError(null);
    setJob(null);
    const res = await fetch('/api/v1/demo/summaries', { method: 'POST', body: JSON.stringify({ text }) });
    const body = await res.json();
    if (!res.ok) return setError(body.error?.message ?? t('requestFailed'));
    setJobId(body.jobId);
  }

  async function review(approved: boolean) {
    const res = await fetch(`/api/v1/jobs/${jobId}/review`, {
      method: 'POST',
      body: JSON.stringify({ approved }),
    });
    if (!res.ok) setError((await res.json()).error?.message ?? t('reviewFailed'));
  }

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-2 lg:items-start">
      <div className="grid gap-4">
        <div className="grid gap-1.5 text-sm">
          <label htmlFor={textId}>{t('textLabel')}</label>
          <textarea
            id={textId}
            className="field h-auto min-h-56 w-full py-3"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <Button size="lg" className="w-fit" disabled={!text.trim()} onClick={submit}>
          {t('submit')}
        </Button>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <section aria-live="polite" className="min-h-56 rounded-card border border-border bg-card p-5 text-sm">
        {job ? (
          <>
            <p className="font-medium">{t('status', { status: job.status, attempts: job.attempts })}</p>
            {job.status === 'WAITING_FOR_INPUT' && (
              <div className="mt-4 flex gap-2">
                <Button onClick={() => review(true)}>{t('approve')}</Button>
                <Button variant="outline" onClick={() => review(false)}>
                  {t('reject')}
                </Button>
              </div>
            )}
            {job.error && <p className="mt-3 text-destructive">{job.error}</p>}
            <pre className="mt-4 overflow-auto rounded-control bg-secondary p-3 font-mono text-xs whitespace-pre-wrap">
              {JSON.stringify(job.result, null, 2)}
            </pre>
          </>
        ) : (
          <MorsePattern seed={21} cols={12} rows={6} className="w-full opacity-60" />
        )}
      </section>
    </div>
  );
}
