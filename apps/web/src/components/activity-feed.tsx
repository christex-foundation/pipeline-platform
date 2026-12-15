import { ClipboardCheck, GitCommitHorizontal, ListTodo } from 'lucide-react';
import { getFormatter, getTranslations } from 'next-intl/server';
import { Box, Row } from '@/components/activity-box';

type Item = {
  id: string;
  at: Date;
  kind: 'task' | 'assessment' | 'contribution';
  text: string;
  detail?: string;
  who?: string | null;
};

/** Rows per box, as in the GitHub section above it. */
const SHOWN = 3;

/**
 * The project's work on Raydr, in the same three boxes as its GitHub activity: accepted tasks, check runs and
 * verified contributions, newest first.
 */
export async function ActivityFeed({
  feed,
}: {
  feed: { items: Item[]; activeContributors: number; windowDays: number };
}) {
  const t = await getTranslations('Activity');
  const format = await getFormatter();
  const date = (at: Date) => format.dateTime(new Date(at), { dateStyle: 'medium' });
  const of = (kind: Item['kind']) => feed.items.filter((i) => i.kind === kind).slice(0, SHOWN);
  const icon = (Icon: typeof ListTodo) => <Icon aria-hidden className="size-4 text-muted-foreground" />;
  return (
    <section aria-labelledby="activity-h">
      <h2 id="activity-h" className="text-lg">
        {t('onRaydr')}
      </h2>
      <p className="mt-2 max-w-[70ch] text-sm text-muted-foreground">
        {t('active', { n: feed.activeContributors, days: feed.windowDays })}
      </p>
      {/* Boxes with nothing in them are left out (one Dit per screen, not one per empty box); none at all is one line. */}
      {!feed.items.length && <p className="mt-5 text-sm text-muted-foreground">{t('empty')}</p>}
      <div className="mt-5 space-y-4 empty:hidden">
        {!!of('task').length && (
          <Box Icon={ListTodo} title={t('box.tasks')} empty={t('box.noTasks')}>
            {of('task').map((i) => (
              <Row
                key={i.id}
                lead={icon(ListTodo)}
                title={i.text}
                meta={t('row.task', { when: date(i.at) })}
              />
            ))}
          </Box>
        )}
        {!!of('assessment').length && (
          <Box Icon={ClipboardCheck} title={t('box.checks')} empty={t('box.noChecks')}>
            {of('assessment').map((i) => (
              <Row
                key={i.id}
                lead={icon(ClipboardCheck)}
                title={t('row.checkTitle', { text: i.text })}
                meta={t('row.check', { when: date(i.at) })}
              />
            ))}
          </Box>
        )}
        {!!of('contribution').length && (
          <Box Icon={GitCommitHorizontal} title={t('box.contributions')} empty={t('box.noContributions')}>
            {of('contribution').map((i) => (
              <Row
                key={i.id}
                lead={icon(GitCommitHorizontal)}
                title={i.text}
                meta={t('row.contribution', { who: i.who ?? t('someone'), when: date(i.at) })}
              />
            ))}
          </Box>
        )}
      </div>
    </section>
  );
}
