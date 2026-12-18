import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { OG_SIZE, OgFrame, ogMuted } from '@/lib/og';

export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Raydr: take your idea to market, and keep growing';

/** The default link preview for every page that has no image of its own. */
export default async function Image() {
  const t = await getTranslations('Meta.og');
  return new ImageResponse(
    <OgFrame>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          fontSize: 66,
          fontWeight: 600,
          lineHeight: 1.08,
          letterSpacing: -1.5,
        }}
      >
        {t('headline')}
      </div>
      <div style={{ display: 'flex', marginTop: 28, fontSize: 30, color: ogMuted }}>{t('sub')}</div>
    </OgFrame>,
    size,
  );
}
