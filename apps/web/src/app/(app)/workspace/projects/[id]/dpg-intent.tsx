'use client';

import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { messageReader } from '@/lib/messages';
import { useAction } from '@/lib/use-action';

/** "Do you plan to apply to be a digital public good?" Decides which checks run and whether the DPG pages show. */
export function DpgIntent({
  projectId,
  intent,
  canEdit,
  messages,
}: {
  projectId: string;
  intent: boolean | null;
  canEdit: boolean;
  /** Passed from the server so they ship with these pages only (see client-namespaces.ts). */
  messages: Record<string, unknown>;
}) {
  const t = messageReader(messages);
  const { run, busy, error } = useAction();
  const on = intent === true;
  return (
    <div className="max-w-[65ch] space-y-3 text-sm">
      <p role="status" className="font-medium">
        {t(on ? 'on' : intent === null ? 'unanswered' : 'off')}
      </p>
      <p className="text-muted-foreground">{t(on ? 'onHelp' : 'offHelp')}</p>
      {canEdit && (
        <Button
          variant="outline"
          disabled={busy}
          onClick={() =>
            void run(() =>
              api(`/api/v1/projects/${projectId}/dpg-intent`, { method: 'PUT', body: { intent: !on } }),
            )
          }
        >
          {t(on ? 'turnOff' : 'turnOn')}
        </Button>
      )}
      <FormError code={error} />
    </div>
  );
}
