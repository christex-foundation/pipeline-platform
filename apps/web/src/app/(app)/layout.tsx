import type { ReactNode } from 'react';

/**
 * The signed-in app (workspace, inbox, settings): no marketing header or footer. Each section's layout wraps its
 * pages in the app shell, which brings its own sidebar and top bar.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh flex-1 flex-col">{children}</div>;
}
