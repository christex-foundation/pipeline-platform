import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Dit } from '@/components/brand/dit';
import { Button, buttonVariants } from '@/components/ui/button';
import { currentActor } from '@/server/actor';
import { signOut } from '@/server/auth';
import { getContainer } from '@/server/container';
import { AcceptInvitation } from './accept';
import { PRIVATE } from '@/lib/seo';

export const metadata = PRIVATE;

export const dynamic = 'force-dynamic';

/**
 * One card, four states: the link no longer works; signed out (accepting comes with signing in or a new account);
 * signed in as someone else; ready to accept.
 */
export default async function InvitationPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ accept?: string }>;
}) {
  const { token } = await params;
  const t = await getTranslations('Invitation');
  const tw = await getTranslations('Workspace');
  const s = getContainer().services;
  const actor = await currentActor();
  const inv = await s.invitations.preview(token);
  const mine = actor.kind === 'user' ? ((await s.identity.getMe(actor)).email?.toLowerCase() ?? null) : null;

  const shell = (mood: 'happy' | 'concerned', title: string, children: React.ReactNode) => (
    <main className="mx-auto max-w-md px-5 py-14 sm:py-20">
      <div className="animate-rise rounded-card border border-border bg-card p-7 sm:p-9">
        <Dit mood={mood} className="size-16" />
        <h1 className="mt-6 text-2xl font-medium text-balance">{title}</h1>
        {children}
      </div>
    </main>
  );
  const body = 'mt-3 text-muted-foreground';
  const cta = `${buttonVariants({ size: 'lg' })} mt-7 h-11 w-full`;

  if (!inv)
    return shell(
      'concerned',
      t('goneTitle'),
      <>
        <p className={body}>{t('goneBody')}</p>
        <Link href={mine ? '/workspace' : '/signin'} className={cta}>
          {t(mine ? 'toWorkspace' : 'signIn')}
        </Link>
      </>,
    );

  const transfer = inv.role === 'OWNER_TRANSFER';
  const role =
    inv.kind === 'project'
      ? tw(`roles.${inv.role as 'MAINTAINER' | 'COLLABORATOR'}`)
      : tw(
          `orgRoles.${transfer ? 'OWNER' : (inv.role as 'OWNER' | 'ADMIN' | 'MEMBER' | 'FUNDING_APPROVER')}`,
        );
  const facts = (
    <dl className="mt-6 divide-y divide-border border-y border-border text-sm">
      {[
        [t('role'), role],
        ...(inv.invitedBy ? [[t('invitedBy'), inv.invitedBy]] : []),
        [t('sentTo'), inv.email],
      ].map(([k, v]) => (
        <div key={k} className="flex justify-between gap-6 py-2.5">
          <dt className="shrink-0 text-muted-foreground">{k}</dt>
          <dd className="min-w-0 text-right font-medium break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
  const title = t(transfer ? 'titleTransfer' : 'titleFor', { name: inv.name });
  const roleHelp =
    inv.kind === 'project' ? (
      <p className="mt-4 text-sm text-muted-foreground">
        {t(`roleHelp.${inv.role as 'MAINTAINER' | 'COLLABORATOR'}`)}
      </p>
    ) : null;

  if (!mine) {
    const signIn = `/signin?callbackUrl=${encodeURIComponent(`/invitations/${token}?accept=1`)}`;
    return shell(
      'happy',
      title,
      <>
        {facts}
        {roleHelp}
        <p className="mt-4 text-sm text-muted-foreground">
          {t(inv.hasAccount ? 'hasAccount' : 'noAccount', { email: inv.email })}
        </p>
        <Link href={signIn} className={cta}>
          {t(inv.hasAccount ? 'acceptSignIn' : 'acceptCreate')}
        </Link>
      </>,
    );
  }

  if (mine !== inv.email)
    return shell(
      'concerned',
      t('wrongTitle'),
      <>
        <p className={body}>{t('wrongBody', { mine, email: inv.email })}</p>
        {facts}
        <form
          action={async () => {
            'use server';
            await signOut({ redirectTo: `/invitations/${token}` });
          }}
        >
          <Button type="submit" size="lg" className="mt-7 h-11 w-full">
            {t('signOut')}
          </Button>
        </form>
      </>,
    );

  return shell(
    'happy',
    title,
    <>
      {facts}
      {roleHelp}
      <div className="mt-7">
        <AcceptInvitation token={token} name={inv.name} auto={(await searchParams).accept === '1'} />
      </div>
    </>,
  );
}
