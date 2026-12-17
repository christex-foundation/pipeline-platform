import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getFormatter, getTranslations } from 'next-intl/server';
import { MARKS } from '@/components/brand/provider-marks';
import { Button } from '@/components/ui/button';
import { currentActor } from '@/server/actor';
import { signOut } from '@/server/auth';
import { getContainer } from '@/server/container';
import { ApiTokens, DataRequests, DeletionRequest, ProfileForm, SessionList, TotpSetup } from './forms';
import { SettingsSection, SettingsTabs } from './tabs';

export const dynamic = 'force-dynamic';

const PROVIDERS: Record<string, string> = { github: 'GitHub', google: 'Google', email: 'Email' };

export default async function Account() {
  const actor = await currentActor();
  if (actor.kind !== 'user') redirect('/signin?callbackUrl=/account');
  const t = await getTranslations('Account');
  const format = await getFormatter();
  const s = getContainer().services.identity;
  const [me, sessions, apiTokens, dataRequests] = await Promise.all([
    s.getMe(actor),
    s.listSessions(actor),
    getContainer().services.apiTokens.list(actor),
    getContainer().services.privacy.myRequests(actor),
  ]);
  return (
    <main className="max-w-4xl">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6">
        <h1 className="text-2xl font-semibold sm:text-3xl">{t('title')}</h1>
        <form
          action={async () => {
            'use server';
            await signOut({ redirectTo: '/' });
          }}
        >
          <Button type="submit" variant="outline">
            {t('signOut')}
          </Button>
        </form>
      </header>
      <SettingsTabs current="account" />

      <div className="divide-y divide-border">
        <SettingsSection id="profile-h" title={t('profile')} help={t('detailsHelp')}>
          <dl className="space-y-1.5">
            <dt className="text-sm font-medium">{t('emailLabel')}</dt>
            <dd className="font-medium break-all">{me.email}</dd>
            <dd className="text-sm text-muted-foreground">{t('emailHelp')}</dd>
          </dl>
          <div className="mt-6">
            <ProfileForm profile={me.profile} />
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            {t.rich('publicMoved', {
              link: (chunks) => (
                <Link
                  href="/workspace/profile"
                  className="text-foreground underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
                >
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </SettingsSection>

        <SettingsSection id="accounts-h" title={t('linked')} help={t('linkedSection')}>
          <ul className="divide-y divide-border border-y border-border">
            {me.accounts.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-3 text-sm">
                <span aria-hidden className="flex size-5 items-center justify-center">
                  {MARKS[a.provider] ?? null}
                </span>
                {PROVIDERS[a.provider] ?? a.provider}
              </li>
            ))}
            {me.accounts.length === 0 && (
              <li className="py-3 text-sm text-muted-foreground">{t('emailOnly')}</li>
            )}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">{t('linkedHelp')}</p>
        </SettingsSection>

        <SettingsSection id="sessions-h" title={t('sessions')} help={t('sessionsHelp')}>
          <SessionList
            sessions={sessions.map((x) => ({
              id: x.id,
              current: x.current,
              userAgent: x.userAgent ?? null,
              expires: format.dateTime(x.expires, { dateStyle: 'medium' }),
            }))}
          />
        </SettingsSection>

        <SettingsSection id="tokens-h" title={t('aiTools')} help={t('aiToolsHelp')}>
          <ApiTokens
            tokens={apiTokens.map((k) => ({
              id: k.id,
              name: k.name,
              prefix: k.prefix,
              scopes: k.scopes,
              meta: [
                k.lastUsedAt
                  ? t('tokenLastUsed', { date: format.dateTime(k.lastUsedAt, { dateStyle: 'medium' }) })
                  : t('tokenNeverUsed'),
                t('expires', { date: format.dateTime(k.expiresAt, { dateStyle: 'medium' }) }),
              ].join(' · '),
            }))}
          />
          <p className="mt-4 text-sm text-muted-foreground">
            <Link
              href="/ai-tools"
              className="text-foreground underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current"
            >
              {t('tokenHowTo')}
            </Link>
          </p>
        </SettingsSection>

        {me.platformRoles.length > 0 && (
          <SettingsSection id="totp-h" title={t('totp')} help={t('totpHelp')}>
            {me.totpEnrolled ? <p className="text-sm">{t('totpOn')}</p> : <TotpSetup />}
          </SettingsSection>
        )}

        <SettingsSection id="data-h" title={t('yourData')} help={t('dataHelp')}>
          <DataRequests requests={JSON.parse(JSON.stringify(dataRequests))} />
        </SettingsSection>

        <SettingsSection id="delete-h" title={t('deletion')} help={t('deletionHelp')} tone="danger">
          <DeletionRequest pending={me.status === 'PENDING_DELETION'} />
        </SettingsSection>
      </div>
    </main>
  );
}
