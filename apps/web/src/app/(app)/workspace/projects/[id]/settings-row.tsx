import type { ReactNode } from 'react';

/** One settings section: what it is on the left, the controls on the right, a rule between sections. */
export function SettingsRow({
  id,
  title,
  help,
  children,
}: {
  id: string;
  title: ReactNode;
  help?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-x-12 gap-y-4 border-t border-border pt-8 md:grid-cols-[14rem_minmax(0,1fr)]"
    >
      <div className="space-y-1">
        <h2 id={id} className="text-lg font-medium">
          {title}
        </h2>
        {help && <p className="text-sm text-muted-foreground">{help}</p>}
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}
