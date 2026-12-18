import { isOpenCategory } from '@pipeline/contracts';
import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { COTTON, OG_SIZE, OgFrame, RULE, SIGNAL, ogMuted } from '@/lib/og';
import { loadProject } from './_data';

export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Project on Raydr';

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** A project's link preview: its name, summary and its readiness signal, one marigold dot per check it meets. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const p = await loadProject((await params).slug);
  const t = await getTranslations('Meta.og');
  const met = p.assessment?.metCount ?? 0;
  return new ImageResponse(
    <OgFrame mood={p.assessment ? 'happy' : 'idle'} ditSize={220}>
      <div style={{ display: 'flex', fontSize: 72, fontWeight: 600, lineHeight: 1.05, letterSpacing: -2 }}>
        {clip(p.name, 48)}
      </div>
      {p.summary && (
        <div style={{ display: 'flex', marginTop: 22, fontSize: 30, lineHeight: 1.35, color: ogMuted }}>
          {clip(p.summary, 130)}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 44 }}>
        <div style={{ display: 'flex', fontSize: 28, color: p.assessment ? COTTON : ogMuted }}>
          {p.assessment ? t('readiness', { met }) : isOpenCategory(p.category) ? t('notAssessed') : ''}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 18 }}>
          {Array.from({ length: 9 }, (_, i) => (
            <div
              key={i}
              style={{
                width: i < met ? 18 : 44,
                height: 18,
                marginRight: 12,
                borderRadius: 9,
                background: i < met ? SIGNAL : RULE,
              }}
            />
          ))}
        </div>
      </div>
    </OgFrame>,
    size,
  );
}
