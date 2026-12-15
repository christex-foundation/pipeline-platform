import { getTranslations } from 'next-intl/server';
import { LegalPage } from '@/components/legal-page';
import { staticMeta } from '@/lib/seo';

export const generateMetadata = () => staticMeta('privacy', '/privacy');

export default async function PrivacyPage() {
  const t = await getTranslations('Static.privacy');
  return (
    <LegalPage
      path="/privacy"
      seed={84}
      title={t('title')}
      note={t('note')}
      sections={t('body')
        .split('\n\n')
        .map((b) => ({ b }))}
    />
  );
}
