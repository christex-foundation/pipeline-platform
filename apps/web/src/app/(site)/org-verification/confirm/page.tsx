import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { getContainer } from '@/server/container';
import { PRIVATE } from '@/lib/seo';
import { Notice, noticeBody } from '../../notice';

export const metadata = PRIVATE;

export const dynamic = 'force-dynamic';

/** Emailed link. Confirming is a button (POST), so mail scanners opening the link change nothing. */
export default async function ConfirmOrgEmail({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; r?: string }>;
}) {
  const { token, r } = await searchParams;
  const t = await getTranslations('OrgVerification');
  async function confirm() {
    'use server';
    const ok = token
      ? await getContainer()
          .services.orgVerification.confirmEmail(token)
          .then(
            () => true,
            () => false,
          )
      : false;
    redirect(`/org-verification/confirm?r=${ok ? 'ok' : 'bad'}`);
  }
  if (r === 'ok')
    return (
      <Notice mood="happy" title={t('confirmTitle')}>
        <p className={noticeBody}>{t('confirmed')}</p>
      </Notice>
    );
  if (r === 'bad' || !token)
    return (
      <Notice mood="concerned" title={t('confirmTitle')}>
        <p className={noticeBody}>{t('badToken')}</p>
      </Notice>
    );
  return (
    <Notice title={t('confirmTitle')}>
      <form action={confirm} className="mt-7">
        <Button type="submit" size="lg" className="h-11 w-full">
          {t('confirm')}
        </Button>
      </form>
    </Notice>
  );
}
