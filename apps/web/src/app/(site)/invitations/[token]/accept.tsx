'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';

type Accepted =
  { kind: 'project'; projectId: string; role: string } | { kind: 'organization'; orgId: string };

/** Collaborators cannot open the project workspace, so they arrive on their own, with a note that they joined. */
const destination = (r: Accepted) =>
  r.kind === 'organization'
    ? `/workspace/orgs/${r.orgId}`
    : r.role === 'COLLABORATOR'
      ? `/workspace?joined=${r.projectId}`
      : `/workspace/projects/${r.projectId}`;

export function AcceptInvitation({ token, name, auto }: { token: string; name: string; auto?: boolean }) {
  const t = useTranslations('Invitation');
  const router = useRouter();
  const { run, error } = useAction();
  // From the click (or the automatic start) until the next page: the button gives way to what is happening.
  const [working, setWorking] = useState(!!auto);
  const accept = async () => {
    setWorking(true);
    const r = await run(
      () => api<Accepted>('/api/v1/invitations/accept', { method: 'POST', body: { token } }),
      { refresh: false },
    );
    if (r) router.push(destination(r));
    else setWorking(false);
  };
  // They already pressed Accept before signing in: finish it without a second click. Once, even in Strict Mode.
  const started = useRef(false);
  useEffect(() => {
    if (!auto || started.current) return;
    started.current = true;
    void accept();
  }, []);
  return (
    <div className="space-y-3">
      {!working && (
        <Button size="lg" className="h-11 w-full" onClick={accept}>
          {t('accept')}
        </Button>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {working ? t('adding', { name }) : ''}
      </p>
      <FormError code={error} />
    </div>
  );
}
