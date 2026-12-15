import { DomainError } from '@pipeline/domain';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/server/actor';
import { getContainer } from '@/server/container';
import { AppealForm } from './form';
import { PRIVATE } from '@/lib/seo';
import { Notice, noticeLink } from '../../notice';

export const metadata = PRIVATE;

export default async function AppealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireUser(`/appeals/${id}`);
  const t = await getTranslations('Appeal');
  let a;
  try {
    a = await getContainer().services.moderation.action(actor, id);
  } catch (e) {
    if (e instanceof DomainError && e.code === 'moderation.not_found') notFound();
    throw e;
  }
  const settled = a.reversedAt || a.appeal?.status === 'REVERSED';
  return (
    <Notice mood={settled ? 'happy' : 'concerned'} title={t('title')} wide>
      <p className="mt-3 text-lg text-pretty">{t(`action.${a.action}`)}</p>
      <dl className="mt-6 border-y border-border py-4 text-sm">
        <dt className="text-muted-foreground">{t('reason')}</dt>
        <dd className="mt-1 whitespace-pre-wrap">{a.reason}</dd>
      </dl>
      <div className="mt-6">
        {a.reversedAt ? (
          <p role="status" className="text-success">
            {t('reversed')}
          </p>
        ) : a.appeal ? (
          <div role="status" className="space-y-1">
            <p className="font-medium">{t(`status.${a.appeal.status}`)}</p>
            {a.appeal.note && <p className="text-sm text-muted-foreground">{a.appeal.note}</p>}
          </div>
        ) : (
          <AppealForm actionId={id} />
        )}
      </div>
      <p className="mt-6">
        <a href="/guidelines" className={noticeLink}>
          {t('policy')}
        </a>
      </p>
    </Notice>
  );
}
