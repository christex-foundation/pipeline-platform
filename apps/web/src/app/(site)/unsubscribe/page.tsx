import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { getContainer } from '@/server/container';
import { PRIVATE } from '@/lib/seo';
import { Notice, noticeBody, noticeLink } from '../notice';

export const metadata = PRIVATE;

export const dynamic = 'force-dynamic';

/** Email body link: confirm with a button (a GET never changes anything, so link scanners can't unsubscribe you). */
export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string }>;
}) {
  const { token, done } = await searchParams;
  const t = await getTranslations('Unsubscribe');
  async function confirm() {
    'use server';
    if (token)
      await getContainer()
        .services.notifications.unsubscribe(token)
        .catch(() => undefined);
    const { redirect } = await import('next/navigation');
    redirect('/unsubscribe?done=1');
  }
  const manage = (
    <p className="mt-6">
      <a href="/account/notifications" className={noticeLink}>
        {t('manage')}
      </a>
    </p>
  );
  if (done)
    return (
      <Notice mood="happy" title={t('doneTitle')}>
        <p className={noticeBody}>{t('done')}</p>
        {manage}
      </Notice>
    );
  if (!token)
    return (
      <Notice mood="concerned" title={t('invalidTitle')}>
        <p className={noticeBody}>{t('invalid')}</p>
        {manage}
      </Notice>
    );
  return (
    <Notice title={t('title')}>
      <p className={noticeBody}>{t('help')}</p>
      <form action={confirm} className="mt-7">
        <Button type="submit" size="lg" className="h-11 w-full">
          {t('confirm')}
        </Button>
      </form>
      {manage}
    </Notice>
  );
}
