import { Inbox, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';
import { Wordmark } from './brand/wordmark';
import { HeaderShell } from './header-shell';
import { MenuDisclosure } from './menu-disclosure';
import { NavLinks } from './nav-links';
import { buttonVariants } from './ui/button';

export async function SiteHeader() {
  const t = await getTranslations('Nav');
  const actor = await currentActor();
  const signedIn = actor.kind === 'user';
  const unread = signedIn ? await getContainer().services.notifications.unreadCount(actor) : 0;
  const main = [
    { href: '/explore', label: t('explore') },
    { href: '/tasks', label: t('tasks') },
    { href: '/tour', label: t('tour') },
    { href: '/about', label: t('about') },
  ];
  const count = unread > 99 ? '99+' : String(unread);
  const inboxLabel = unread > 0 ? `${t('inbox')}, ${count} ${t('unread')}` : t('inbox');
  const workspace = (
    <Link href="/workspace" data-magnetic className={buttonVariants({ size: 'lg' })}>
      {t('workspace')}
    </Link>
  );
  // Wide screens: the inbox is an icon with its unread count; the menu below keeps the word.
  const account = signedIn ? (
    <>
      <Link
        href="/inbox"
        aria-label={inboxLabel}
        title={t('inbox')}
        className="relative mr-2 flex size-11 items-center justify-center rounded-control text-muted-foreground transition-colors duration-(--dur-micro) hover:bg-accent hover:text-foreground"
      >
        <Inbox aria-hidden className="size-5" />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] leading-5 font-semibold text-primary-foreground ring-2 ring-background"
            data-num
          >
            {count}
          </span>
        )}
      </Link>
      {workspace}
    </>
  ) : (
    <>
      {/* No prefetch for signed-out visitors' sign-in links: they'd load two pages of payload on every visit. */}
      <Link
        href="/signin"
        prefetch={false}
        className="inline-flex min-h-11 items-center rounded-control px-3 text-sm text-muted-foreground transition-colors duration-(--dur-micro) hover:text-foreground"
      >
        {t('signIn')}
      </Link>
      <Link
        href="/workspace/projects/new"
        prefetch={false}
        data-magnetic
        className={buttonVariants({ size: 'lg' })}
      >
        {t('register')}
      </Link>
    </>
  );
  return (
    <HeaderShell>
      <nav aria-label={t('main')} className="mx-auto flex h-full max-w-7xl items-center gap-8 px-5 sm:px-8">
        <Link
          href="/"
          className="flex min-h-11 shrink-0 items-center text-foreground transition-opacity duration-(--dur-micro) hover:opacity-75"
        >
          <Wordmark animated className="h-4 w-auto" />
        </Link>
        <div className="hidden md:block">
          <NavLinks items={main} />
        </div>
        <div className="ml-auto hidden items-center gap-1 md:flex">{account}</div>
        {/* Small screens: a disclosure that still opens without JavaScript. */}
        <MenuDisclosure
          className="group relative ml-auto md:hidden"
          summaryClassName="relative flex size-11 items-center justify-center rounded-control border border-field group-open:border-ink-3"
          summary={
            <>
              <Menu aria-hidden className="size-5 group-open:hidden" />
              <X aria-hidden className="hidden size-5 group-open:block" />
              <span className="sr-only">{t('menu')}</span>
              {unread > 0 && (
                <span aria-hidden className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />
              )}
            </>
          }
        >
          <div className="absolute right-0 mt-2 flex max-h-[calc(100dvh-5rem)] w-[min(16rem,calc(100vw-2.5rem))] flex-col gap-1 overflow-y-auto rounded-card border border-field bg-popover p-2">
            {main.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                className="flex min-h-11 items-center rounded-control px-3 text-sm hover:bg-accent"
              >
                {i.label}
              </Link>
            ))}
            <hr className="my-1 border-border" />
            {signedIn ? (
              <>
                <Link
                  href="/inbox"
                  aria-label={inboxLabel}
                  className="flex min-h-11 items-center justify-between rounded-control px-3 text-sm hover:bg-accent"
                >
                  {t('inbox')}
                  {unread > 0 && (
                    <span
                      aria-hidden
                      className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground"
                      data-num
                    >
                      {count}
                    </span>
                  )}
                </Link>
                {workspace}
              </>
            ) : (
              account
            )}
          </div>
        </MenuDisclosure>
      </nav>
    </HeaderShell>
  );
}
