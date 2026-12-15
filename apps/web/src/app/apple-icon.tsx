import { ImageResponse } from 'next/og';
import { INDIGO, ditImage } from '@/lib/og';

export const runtime = 'nodejs';
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** Home-screen icon: Dit's face on indigo. */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: INDIGO,
      }}
    >
      {ditImage('idle', 132, true)}
    </div>,
    size,
  );
}
