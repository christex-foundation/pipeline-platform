import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { buttonVariants } from '@/components/ui/button';
import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';
import { AcceptInvitation } from './accept';
import { PRIVATE } from '@/lib/seo';

export const metadata = PRIVATE;

export const dynamic = 'force-dynamic';

export default async function InvitationPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ accept?: string }>;
}) {
  const { token } = await params;
  const t = await getTranslations('Invitation');
  if ((await currentActor()).kind !== 'user') {
    // Signed out: say what the invitation is and that accepting comes with an account, then come back and finish.
    const signIn = `/signin?callbackUrl=${encodeURIComponent(`/invitations/${token}?accept=1`)}`;
    const inv = await getContainer().services.invitations.preview(token);
    if (!inv) redirect(signIn);
    return (
      <main className="mx-auto max-w-md space-y-4 px-6 py-12">
        <h1 className="text-2xl font-semibold">{t('titleFor', { name: inv.name })}</h1>
        <p className="text-sm text-muted-foreground">
          {t(inv.hasAccount ? 'hasAccount' : 'noAccount', { name: inv.name, email: inv.email })}
        </p>
        <Link href={signIn} className={buttonVariants()}>
          {t(inv.hasAccount ? 'acceptSignIn' : 'acceptCreate')}
        </Link>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-md space-y-4 px-6 py-12">
      <h1 className="text-2xl font-semibold">{t('title')}</h1>
      <p className="text-sm text-muted-foreground">{t('help')}</p>
      <AcceptInvitation token={token} auto={(await searchParams).accept === '1'} />
    </main>
  );
}
