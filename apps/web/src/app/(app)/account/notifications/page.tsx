import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/server/actor';
import { getContainer } from '@/server/container';
import { SettingsTabs } from '../tabs';
import { Preferences, ResumeEmail } from './forms';

export default async function NotificationSettingsPage() {
  const actor = await requireUser('/account/notifications');
  const t = await getTranslations('NotificationSettings');
  const ta = await getTranslations('Account');
  const prefs = await getContainer().services.notifications.preferences(actor);
  return (
    <main id="main" className="max-w-3xl">
      <header className="space-y-1 pb-6">
        <h1 className="text-2xl font-semibold sm:text-3xl">{ta('title')}</h1>
      </header>
      <SettingsTabs current="notifications" />
      <div className="space-y-6 pt-8">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{t('title')}</h2>
          <p className="text-sm text-muted-foreground">{t('lede')}</p>
        </div>
        {prefs.suppressed && <ResumeEmail reason={prefs.suppressed.reason} />}
        <Preferences types={prefs.types} />
      </div>
    </main>
  );
}
