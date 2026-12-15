import { getTranslations } from 'next-intl/server';
import { LegalPage } from '@/components/legal-page';
import { staticMeta } from '@/lib/seo';

export const generateMetadata = () => staticMeta('dpa', '/dpa');

/** Mirrors docs/compliance/privacy/processing-register.md; update both together. */
export default async function DpaPage() {
  const t = await getTranslations('Pages');
  const rows = t.raw('dpa.processors') as Record<string, { s: string; r: string; d: string }>;
  const sections = t.raw('dpa.sections') as Record<string, { t: string; b: string }>;
  return (
    <LegalPage
      path="/dpa"
      seed={73}
      title={t('dpa.title')}
      lede={t('dpa.lede')}
      note={t('draft')}
      table={{
        id: 'processors',
        caption: t('dpa.processorsTitle'),
        head: [t('dpa.service'), t('dpa.role'), t('dpa.data')],
        rows: Object.values(rows).map((r) => [r.s, r.r, r.d]),
      }}
      sections={Object.entries(sections).map(([id, s]) => ({ id, ...s }))}
    />
  );
}
