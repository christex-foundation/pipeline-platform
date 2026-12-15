import { getTranslations } from 'next-intl/server';
import { LegalPage } from '@/components/legal-page';
import { staticMeta } from '@/lib/seo';

export const generateMetadata = () => staticMeta('guidelines', '/guidelines');

export default async function GuidelinesPage() {
  const t = await getTranslations('Static.guidelines');
  return (
    <LegalPage
      path="/guidelines"
      seed={81}
      title={t('title')}
      note={t('note')}
      sections={t('body')
        .split('\n\n')
        .map((b) => ({ b }))}
    />
  );
}
