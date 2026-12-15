/**
 * Raydr's signature: a project's readiness as a line of Morse. Each check met is a marigold dot; each one still open
 * is a quiet dash. Decorative: the count always sits beside it in words.
 */
export function ReadinessSignal({
  met,
  total = 9,
  className = 'h-2.5 gap-1.5',
}: {
  met: number;
  total?: number;
  /** Mark height and spacing, e.g. `h-2 gap-1` in a card, `h-4 gap-2.5` on a hero. */
  className?: string;
}) {
  const lit = Math.max(0, Math.min(total, Math.round(met)));
  return (
    <span aria-hidden="true" className={`inline-flex items-center ${className}`}>
      {/* Hovering the card or link around it sends a ripple down the line, one mark after another. */}
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          style={{ transitionDelay: `${i * 30}ms` }}
          className={`h-full shrink-0 rounded-full transition-transform duration-(--dur-short) ease-out group-hover:-translate-y-0.5 ${i < lit ? 'aspect-square bg-signal' : 'aspect-[2.6] bg-field/45'}`}
        />
      ))}
    </span>
  );
}
