import { getTranslations } from 'next-intl/server';
import { LegalPage } from '@/components/legal-page';
import { staticMeta } from '@/lib/seo';

export const generateMetadata = () => staticMeta('terms', '/terms');

export default async function TermsPage() {
  const t = await getTranslations('Static.terms');
  return (
    <LegalPage
      path="/terms"
      seed={88}
      title={t('title')}
      note={t('note')}
      sections={t('body')
        .split('\n\n')
        .map((b) => ({ b }))}
    />
  );
}
