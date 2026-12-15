/** A task's size as five short bars, one filled per step; the words sit beside it. */
export function TaskSize({ n, label }: { n: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
      <span aria-hidden className="inline-flex h-2.5 items-end gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            style={{ height: `${40 + i * 12}%` }}
            className={`w-1 rounded-full ${i <= n ? 'bg-foreground' : 'bg-field/45'}`}
          />
        ))}
      </span>
      {label}
    </span>
  );
}
