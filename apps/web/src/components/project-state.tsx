import { getTranslations } from 'next-intl/server';

/** One look for a project's review state everywhere: text always, tone only as a second cue. */
export async function ProjectState({ state }: { state: string }) {
  const t = await getTranslations('Admin.state');
  const tone =
    state === 'APPROVED'
      ? 'border-primary/30 text-signal-text'
      : state === 'CHANGES_REQUESTED' || state === 'REJECTED' || state === 'SUSPENDED'
        ? 'border-warn/40 text-warn'
        : 'border-field text-muted-foreground';
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs whitespace-nowrap ${tone}`}>{t(state)}</span>
  );
}
