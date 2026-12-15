import 'server-only';
import type { ReactNode } from 'react';
import type { DitMood } from '@/components/brand/dit';

export const OG_SIZE = { width: 1200, height: 630 };
// Link previews and icons are drawn off-page (next/og), where the CSS tokens don't reach: the N7 values, by hand.
export const INDIGO = '#17204A';
export const COTTON = '#F2ECE0';
export const SIGNAL = '#FFA41B';
export const RULE = '#3A456D';
export const ogMuted = '#A3AABE';

/** Dit as an SVG string, drawn the same way as components/brand/dit.tsx (next/og pages can't use react-dom/server). */
function ditSvg(mood: DitMood, face: boolean, cap: string) {
  const bar = (x: number, y: number, h: number) =>
    `<rect x="${x - 3.2}" y="${y - h / 2}" width="6.4" height="${h}" rx="3.2" fill="${INDIGO}"/>`;
  const eyes =
    mood === 'happy'
      ? `<g fill="none" stroke="${INDIGO}" stroke-width="5.1" stroke-linecap="round"><path d="M46 72 Q51 64 56 72"/><path d="M64 72 Q69 64 74 72"/></g>`
      : bar(51, 70, 11) + bar(69, 70, 11);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${face ? '26 38 68 68' : '0 0 120 120'}">` +
    (face ? '' : `<rect x="38" y="20" width="44" height="13" rx="6.5" fill="${cap}"/>`) +
    `<circle cx="60" cy="72" r="32" fill="${SIGNAL}"/>${eyes}</svg>`
  );
}

/** An SVG string as an image: the preview renderer draws <img> reliably, nested SVG components less so. */
function svgImage(svg: string, width: number, height = width) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by next/og, not a page
    <img
      src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`}
      width={width}
      height={height}
      alt=""
    />
  );
}

export function ditImage(mood: DitMood, size: number, face = false) {
  return svgImage(ditSvg(mood, face, COTTON), size);
}

/** The Signal mark: R in Morse, dot dash dot, the first dot lit. */
export function markImage(width: number, ink = COTTON) {
  return svgImage(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 30 100 40"><circle cx="14" cy="50" r="10" fill="${SIGNAL}"/><rect x="32" y="40" width="36" height="20" rx="10" fill="${ink}"/><circle cx="86" cy="50" r="10" fill="${ink}"/></svg>`,
    width,
    (width * 40) / 100,
  );
}

/** The shared frame of every link preview: indigo, the Raydr lockup, content, and Dit. */
export function OgFrame({
  children,
  mood = 'happy',
  ditSize = 280,
}: {
  children: ReactNode;
  mood?: DitMood;
  ditSize?: number;
}) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        background: INDIGO,
        color: COTTON,
        padding: '64px 72px',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {markImage(64)}
          <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, letterSpacing: 8 }}>RAYDR</div>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            justifyContent: 'center',
            paddingRight: 40,
          }}
        >
          {children}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end' }}>{ditImage(mood, ditSize)}</div>
    </div>
  );
}
