export type DitMood = 'idle' | 'thinking' | 'happy' | 'concerned';

/** One rounded bar of Dit's face: an eye, or the dash it wears as a cap. */
function Cap({ x, y, h, w = 3.2 }: { x: number; y: number; h: number; w?: number }) {
  return <rect x={x - w} y={y - h / 2} width={2 * w} height={h} rx={w} />;
}

/**
 * Dit, Raydr's mascot: the dot from R in Morse (dot, dash, dot), wearing its dash like a cap. Marigold body,
 * indigo face, the cap in the surrounding ink so it reads on cotton and on indigo. When it thinks, signal dots
 * rise beside it. Decorative by default; pass `label` when Dit is the only thing saying something.
 */
export function Dit({
  mood = 'idle',
  className = 'size-8',
  label,
  animate = true,
  crop = 'full',
  box,
}: {
  mood?: DitMood;
  className?: string;
  label?: string;
  animate?: boolean;
  /** `face` crops to the body, which stays readable down to 16px; the full figure with its cap needs ~32px. */
  crop?: 'full' | 'face';
  /** Place Dit inside another SVG (user units) instead of sizing it with CSS. */
  box?: { x: number; y: number; size: number };
}) {
  return (
    <svg
      viewBox={crop === 'face' ? '26 38 68 68' : '0 0 120 120'}
      {...(box && { x: box.x, y: box.y, width: box.size, height: box.size })}
      className={`${className} overflow-visible ${animate && mood === 'thinking' ? 'motion-safe:animate-pip-bob' : ''}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {crop === 'full' && <rect x="38" y="20" width="44" height="13" rx="6.5" className="fill-current" />}
      <circle cx="60" cy="72" r="32" className="fill-signal" />
      {mood === 'happy' && crop === 'full' && (
        <circle
          cx="60"
          cy="64"
          r="57"
          fill="none"
          strokeWidth="1.5"
          opacity="0.6"
          className="stroke-signal"
        />
      )}

      {/* Face: the DitWatcher nudges this group toward the pointer. */}
      <g
        data-dit-eyes
        className="fill-signal-ink stroke-signal-ink"
        style={{ transition: 'transform 180ms ease-out' }}
      >
        {mood === 'happy' ? (
          <g fill="none" strokeWidth="5.1" strokeLinecap="round">
            <path d="M46 72 Q51 64 56 72" />
            <path d="M64 72 Q69 64 74 72" />
          </g>
        ) : (
          <g
            stroke="none"
            className={animate ? 'motion-safe:animate-pip-blink' : undefined}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            {mood === 'thinking' && (
              <>
                <Cap x={54} y={67} h={10} />
                <Cap x={72} y={67} h={10} />
              </>
            )}
            {mood === 'concerned' && (
              <>
                <Cap x={51} y={72} h={7} />
                <Cap x={69} y={72} h={7} />
              </>
            )}
            {mood === 'idle' && (
              <>
                <Cap x={51} y={70} h={11} />
                <Cap x={69} y={70} h={11} />
              </>
            )}
          </g>
        )}
        {mood === 'concerned' && (
          <path d="M46 64 L55 61 M74 64 L65 61" fill="none" strokeWidth="2.4" strokeLinecap="round" />
        )}
      </g>

      {/* Thinking: three signal dots rise beside Dit, one after another. */}
      {mood === 'thinking' &&
        crop === 'full' &&
        [
          { cx: 98, cy: 28, r: 3, d: 0 },
          { cx: 106, cy: 19, r: 4, d: 0.45 },
          { cx: 114, cy: 9, r: 5, d: 0.9 },
        ].map((b) => (
          <circle
            key={b.d}
            cx={b.cx}
            cy={b.cy}
            r={b.r}
            className={`fill-signal ${animate ? 'motion-safe:animate-pip-bubble' : ''}`}
            style={{ animationDelay: `${b.d}s`, transformBox: 'fill-box', transformOrigin: 'center' }}
          />
        ))}
    </svg>
  );
}
