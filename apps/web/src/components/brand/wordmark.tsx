/**
 * The Raydr lockup: the Signal mark (R in Morse, dot dash dot, the first dot lit in marigold) beside RAYDR in
 * spaced Martian Mono. The ink comes from `currentColor`, so it reads on cotton and on indigo.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 190 32" role="img" aria-label="Raydr" className={className}>
      <circle cx="4.4" cy="16" r="4.4" className="fill-signal" />
      <rect x="13.2" y="11.6" width="15.8" height="8.8" rx="4.4" className="fill-current" />
      <circle cx="37.8" cy="16" r="4.4" className="fill-current" />
      <text
        x="56"
        y="27.5"
        textLength="134"
        lengthAdjust="spacing"
        className="fill-current font-display"
        style={{ fontSize: 30, fontWeight: 600 }}
      >
        RAYDR
      </text>
    </svg>
  );
}

/** The Signal mark alone, for favicons, avatars and tight spots. */
export function SignalMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <circle cx="14" cy="50" r="10" className="fill-signal" />
      <rect x="32" y="40" width="36" height="20" rx="10" className="fill-current" />
      <circle cx="86" cy="50" r="10" className="fill-current" />
    </svg>
  );
}
