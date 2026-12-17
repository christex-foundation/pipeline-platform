'use client';

// A client component so its thousands of marks are sent once, as HTML, and not repeated in the page's RSC payload.
import { useEffect, useState } from 'react';
import { Dit, type DitMood } from './dit';

const U = 24; // one grid unit in SVG units, the same footprint the old pipe mosaic had
const MORSE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
};
const PHRASES = [
  'RAYDR',
  'OPEN SOURCE',
  'SIGNAL OVER NOISE',
  'FIND GROW FUND',
  'BUILD IN THE OPEN',
  'FREETOWN',
  'READY',
];

/** Small seeded PRNG: the same seed draws the same pattern on the server and in every browser. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Mark = { x: number; y: number; w: number; lit: boolean; o: number };

/** A word hidden in one row: sent whole and lit, starting at the first word gap past `col`. */
export type MorseEgg = { text: string; row: number; col: number };

/** Lays phrases in Morse along each row; every R (dot, dash, dot) is lit, the rest fade toward the edges. */
export function morseMarks(
  cols: number,
  rows: number,
  seed: number,
  density: number,
  hole?: { x: number; y: number; r: number },
  egg?: MorseEgg,
) {
  const W = cols * U;
  const H = rows * U;
  const r = rng(seed);
  const dot = U * 0.3;
  const marks: Mark[] = [];
  for (let row = 0; row < rows; row++) {
    const y = row * U + U / 2;
    let x = -r() * U * 2;
    let text = '';
    while (text.length < cols * 2) text += PHRASES[Math.floor(r() * PHRASES.length)]! + ' ';
    let eggDue = egg?.row === row;
    let eggAt = Infinity; // index in `text` where the egg starts, once placed
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]!;
      if (x > W) break;
      if (ch === ' ') {
        x += U * 1.2;
        if (eggDue && x >= egg!.col * U) {
          text = text.slice(0, i + 1) + egg!.text + ' ' + text.slice(i + 1);
          eggAt = i + 1;
          eggDue = false;
        }
        continue;
      }
      const inEgg = i >= eggAt && i < eggAt + egg!.text.length;
      const keep = r() < density + 0.35 || inEgg;
      for (const sym of MORSE[ch] ?? '') {
        const w = sym === '.' ? dot * 2 : dot * 5;
        const cx = x + w / 2;
        const inHole = hole && Math.hypot(cx - hole.x, y - hole.y) < hole.r;
        // Fade toward the edges so the field sits inside whatever holds it.
        const edge = Math.min(cx / W, 1 - cx / W, y / H, 1 - y / H);
        const o = Math.max(0, Math.min(1, edge * 4));
        if (keep && !inHole && x + w > 0 && x < W && o > 0.05)
          marks.push({ x, y, w, lit: ch === 'R' || inEgg, o });
        x += w + dot * 0.9;
      }
      x += dot * 2;
    }
  }
  return marks;
}

/**
 * Rows of Morse code dyed into the page like gara cloth, with every R lit in marigold: Raydr's picture for empty
 * and in-between places. Dit can sit in the field. Decorative: always hidden from assistive technology.
 */
export function MorsePattern({
  cols = 10,
  rows = 6,
  seed = 7,
  mood = 'idle',
  dit = true,
  density = 0.55,
  className = '',
  cover = false,
  late = false,
  egg,
}: {
  cols?: number;
  rows?: number;
  seed?: number;
  mood?: DitMood;
  /** Leave Dit out for a plain pattern. */
  dit?: boolean;
  density?: number;
  className?: string;
  /** Fill the box like a photograph, cropping the edges, instead of fitting inside it. */
  cover?: boolean;
  /** Draw the marks in the browser after load instead of sending them in the HTML: for big fields, where they would
   *  weigh more than the page's words. */
  late?: boolean;
  /** A word hidden in the field (the landing hero's Easter egg). */
  egg?: MorseEgg;
}) {
  const [drawn, setDrawn] = useState(!late);
  useEffect(() => setDrawn(true), []);
  const W = cols * U;
  const H = rows * U;
  const size = Math.min(H * 0.62, U * 4);
  const spot = { x: W * 0.62, y: H * 0.5 };
  const marks = drawn
    ? morseMarks(cols, rows, seed, density, dit ? { ...spot, r: size * 0.62 } : undefined, egg)
    : [];
  const dye = `morse-dye-${seed}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio={cover ? 'xMidYMid slice' : undefined}
      className={`text-dye ${late ? 'transition-opacity duration-(--dur-long) ease-out' : ''} ${late && !drawn ? 'opacity-0' : ''} ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Displaced a little by noise, so the marks look dyed into cloth rather than drawn. */}
        <filter id={dye} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed={seed} />
          <feDisplacementMap in="SourceGraphic" scale="2.6" />
        </filter>
      </defs>
      <g filter={`url(#${dye})`}>
        {marks.map((m, i) => (
          <rect
            key={i}
            // Rounded: full float precision drew nothing finer and made the landing's HTML ~40% heavier.
            x={+m.x.toFixed(1)}
            y={+(m.y - U * 0.3).toFixed(1)}
            width={+m.w.toFixed(1)}
            height={14.4}
            rx={7.2}
            className={m.lit ? 'fill-signal' : 'fill-current'}
            opacity={+(m.lit ? m.o : m.o * 0.2).toFixed(2)}
          />
        ))}
      </g>
      {/* Dit keeps its own ink; only the marks are dyed. */}
      {dit && (
        <g className="text-foreground">
          <Dit mood={mood} box={{ x: spot.x - size / 2, y: spot.y - size / 2, size }} />
        </g>
      )}
    </svg>
  );
}
