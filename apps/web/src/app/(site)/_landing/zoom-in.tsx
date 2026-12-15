import type { ReactNode } from 'react';

/**
 * The product screenshot comes up to full size as it reaches the middle of the screen, like a camera pushing in.
 * A CSS scroll timeline (globals.css, `.zoom-in`): no script, and it rests at full size where unsupported.
 */
export function ZoomIn({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`zoom-in origin-top ${className}`}>{children}</div>;
}
