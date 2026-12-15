import Link from 'next/link';
import { getFormatter, getTranslations } from 'next-intl/server';
import { requireUser } from '@/server/actor';
import { getContainer } from '@/server/container';
import { MarkAllRead, MarkRead } from './actions';
import { EmptyState } from '@/components/empty-state';

type Item = {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string;
  readAt: Date | null;
  createdAt: Date;
};

const KINDS = [
  'project',
  'assessment',
  'task',
  'contribution',
  'org',
  'funding',
  'profile',
  'moderation',
  'security',
];
// Past this many, a list folds the rest behind "show older".
const SHOWN = 12;

/** Triage: what is new comes first, then everything already seen, grouped by day. */
export default async function InboxPage() {
  const actor = await requireUser('/inbox');
  const t = await getTranslations('Inbox');
  const format = await getFormatter();
  const { items, unread } = await getContainer().services.notifications.inbox(actor);
  const fresh = items.filter((n) => !n.readAt);
  const seen = items.filter((n) => n.readAt);

  const now = new Date();
  const dayOf = (d: Date) => format.dateTime(d, { dateStyle: 'full' });
  const today = dayOf(now);
  const yesterday = dayOf(new Date(now.getTime() - 864e5));
  const dayLabel = (d: Date) => {
    const k = dayOf(d);
    return k === today
      ? t('today')
      : k === yesterday
        ? t('yesterday')
        : format.dateTime(d, { dateStyle: 'medium' });
  };
  const byDay = (list: Item[]) =>
    list.reduce<{ label: string; items: Item[] }[]>((groups, n) => {
      const label = dayLabel(n.createdAt);
      const last = groups.at(-1);
      if (last?.label === label) last.items.push(n);
      else groups.push({ label, items: [n] });
      return groups;
    }, []);

  const row = (n: Item) => {
    const kind = n.type.split('.')[0]!;
    return (
      <li key={n.id} className="group relative grid grid-cols-[1rem_minmax(0,1fr)_auto] gap-x-3 py-4">
        <span aria-hidden className="pt-2">
          {!n.readAt && <span className="block size-2 rounded-full bg-primary" />}
        </span>
        <div className="min-w-0 space-y-1">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
            <span>{t(`kinds.${KINDS.includes(kind) ? kind : 'other'}` as 'kinds.other')}</span>
            <time dateTime={n.createdAt.toISOString()} className="tabular-nums">
              {format.dateTime(n.createdAt, { timeStyle: 'short' })}
            </time>
          </p>
          <Link
            href={n.link}
            className={`block text-pretty underline-offset-4 hover:underline focus-visible:underline ${n.readAt ? 'text-ink-2' : 'font-semibold text-foreground'}`}
          >
            {!n.readAt && <span className="sr-only">{t('unread')} </span>}
            {n.title}
          </Link>
          {n.body && <p className="max-w-[65ch] text-sm text-muted-foreground">{n.body}</p>}
        </div>
        <div className="self-start pt-0.5">{!n.readAt && <MarkRead id={n.id} />}</div>
      </li>
    );
  };
  const days = (list: Item[]) =>
    byDay(list).map((g) => (
      <section key={g.label} aria-label={g.label} className="mt-8 first:mt-0">
        <h3 className="border-b border-border pb-2 font-sans text-sm font-medium text-muted-foreground">
          {g.label}
        </h3>
        <ul className="divide-y divide-border border-b border-border">{g.items.map(row)}</ul>
      </section>
    ));

  const capped = (list: Item[]) => (
    <>
      {days(list.slice(0, SHOWN))}
      {list.length > SHOWN && (
        <details className="group/older mt-6">
          <summary className="cursor-pointer list-none text-sm font-medium underline decoration-signal decoration-2 underline-offset-4 group-open/older:hidden hover:decoration-current [&::-webkit-details-marker]:hidden">
            {t('showOlder', { n: list.length - SHOWN })}
          </summary>
          <div className="mt-8">{days(list.slice(SHOWN))}</div>
        </details>
      )}
    </>
  );

  return (
    <main id="main" className="max-w-3xl">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-border pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold sm:text-3xl">{t('heading')}</h1>
          <p className="text-muted-foreground">{t('summary', { n: unread })}</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Link
            href="/account/notifications"
            className="underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
          >
            {t('preferences')}
          </Link>
          {unread > 0 && <MarkAllRead />}
        </div>
      </header>

      {items.length === 0 ? (
        <EmptyState seed={31} title={t('empty')} body={t('emptyBody')} className="mt-8" />
      ) : (
        <>
          {fresh.length > 0 && (
            <section aria-labelledby="inbox-new" className="mt-8">
              <h2 id="inbox-new" className="mb-5 flex items-baseline gap-2 text-lg font-semibold">
                {t('newGroup')}
                <span
                  data-num
                  className="rounded-full bg-primary px-2 text-xs leading-5 text-primary-foreground"
                >
                  {fresh.length}
                </span>
              </h2>
              {capped(fresh)}
            </section>
          )}
          {seen.length > 0 && (
            <section aria-labelledby="inbox-earlier" className="mt-14">
              <h2 id="inbox-earlier" className="mb-5 text-lg font-semibold">
                {t('earlier')}
              </h2>
              {capped(seen)}
            </section>
          )}
        </>
      )}
    </main>
  );
}
