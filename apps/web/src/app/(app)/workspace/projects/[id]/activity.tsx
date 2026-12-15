import { ClipboardCheck, GitCommitHorizontal, ListTodo } from 'lucide-react';
import { getFormatter, getTranslations } from 'next-intl/server';
import { EmptyState } from '@/components/empty-state';

const ICON = { task: ListTodo, assessment: ClipboardCheck, contribution: GitCommitHorizontal } as const;
const VISIBLE = 8;

type Item = {
  id: string;
  at: Date;
  kind: 'task' | 'assessment' | 'contribution';
  text: string;
  detail?: string;
  who?: string | null;
};
type Row = Item & { day: string; time: string; count: number };

/**
 * The owner's history of the project, grouped by day. The same event repeated on one day is one row with a count,
 * and only the latest rows show until the owner asks for more. Labels come from the event; nothing is inferred.
 */
export async function ProjectActivity({
  feed,
}: {
  feed: { items: Item[]; activeContributors: number; windowDays: number };
}) {
  const t = await getTranslations('Activity');
  const states = await getTranslations('Roadmap.states');
  const format = await getFormatter();

  const rows: Row[] = [];
  const seen = new Map<string, Row>();
  for (const i of feed.items) {
    const at = new Date(i.at);
    const day = format.dateTime(at, { dateStyle: 'medium' });
    const key = [day, i.kind, i.text, i.detail, i.who].join('\u0000');
    const same = seen.get(key);
    if (same) same.count++;
    else {
      const row = { ...i, at, day, time: format.dateTime(at, { timeStyle: 'short' }), count: 1 };
      seen.set(key, row);
      rows.push(row);
    }
  }

  // Task events carry a state (OPEN) or an event kind (github.publish_blocked); show either in words.
  const taskLabel = (detail = '') => {
    if (states.has(detail)) return t('taskMoved', { state: states(detail) });
    const k = `events.${detail.replace(/\./g, '_')}`;
    return t.has(k) ? t(k) : detail;
  };

  const list = (items: Row[], prevDay?: string) => (
    <ol className="space-y-1">
      {items.map((i, n) => {
        const Icon = ICON[i.kind];
        const day = i.day !== (n === 0 ? prevDay : items[n - 1]?.day) ? i.day : null;
        return (
          <li key={`${i.kind}:${i.id}`}>
            {day && (
              <p
                className={`${n === 0 && !prevDay ? '' : 'pt-4'} pb-1 text-xs font-medium text-muted-foreground`}
              >
                {day}
              </p>
            )}
            <div className="flex gap-3 py-1.5 text-sm">
              <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                {i.kind === 'task' ? (
                  <>
                    <p className="text-pretty">{i.text}</p>
                    <p className="text-muted-foreground">{taskLabel(i.detail)}</p>
                  </>
                ) : (
                  <p className="text-pretty">
                    {t(`kind.${i.kind}`, {
                      text: i.text,
                      detail: i.detail ?? '',
                      who: i.who ?? t('someone'),
                    })}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  <time dateTime={i.at.toISOString()}>{i.time}</time>
                  {i.count > 1 && <span className="ml-2">{t('times', { n: i.count })}</span>}
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );

  const shown = rows.slice(0, VISIBLE);
  const rest = rows.slice(VISIBLE);
  return (
    <section aria-labelledby="activity-h" className="space-y-3">
      <div className="space-y-1">
        <h2 id="activity-h" className="text-lg font-medium">
          {t('title')}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t('active', { n: feed.activeContributors, days: feed.windowDays })}
        </p>
      </div>
      {rows.length === 0 ? (
        <EmptyState size="sm" seed={41} title={t('empty')} />
      ) : (
        <div className="border-t border-border pt-4">
          {list(shown)}
          {rest.length > 0 && (
            <details className="group mt-2">
              <summary className="cursor-pointer list-none py-2 text-sm font-medium underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current group-open:hidden [&::-webkit-details-marker]:hidden">
                {t('showMore', { n: rest.length })}
              </summary>
              {list(rest, shown.at(-1)?.day)}
            </details>
          )}
        </div>
      )}
    </section>
  );
}
