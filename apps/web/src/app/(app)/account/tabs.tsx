import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

/** Settings has two pages; this strip moves between them. */
export async function SettingsTabs({ current }: { current: 'account' | 'notifications' }) {
  const t = await getTranslations('Account');
  const tabs = [
    { key: 'account', href: '/account', label: t('tabAccount') },
    { key: 'notifications', href: '/account/notifications', label: t('tabNotifications') },
  ] as const;
  return (
    <nav aria-label={t('tabsLabel')} className="flex gap-6 border-b border-border">
      {tabs.map((x) => (
        <Link
          key={x.key}
          href={x.href}
          aria-current={x.key === current ? 'page' : undefined}
          className="-mb-px border-b-2 border-transparent pb-2.5 text-sm text-muted-foreground transition-colors duration-(--dur-micro) hover:text-foreground aria-[current=page]:border-signal aria-[current=page]:font-medium aria-[current=page]:text-foreground"
        >
          {x.label}
        </Link>
      ))}
    </nav>
  );
}

/** One settings section: what it is on the left, the controls on the right. */
export function SettingsSection({
  id,
  title,
  help,
  children,
  tone,
}: {
  id: string;
  title: string;
  help?: string;
  children: React.ReactNode;
  tone?: 'danger';
}) {
  return (
    <section aria-labelledby={id} className="grid gap-x-10 gap-y-4 py-8 md:grid-cols-[15rem_minmax(0,1fr)]">
      <div className="space-y-1">
        <h2 id={id} className={`text-lg font-semibold ${tone === 'danger' ? 'text-destructive' : ''}`}>
          {title}
        </h2>
        {help && <p className="text-sm text-muted-foreground">{help}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
