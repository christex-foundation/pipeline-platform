import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactNode } from 'react';
import { cn } from 'cn';

/**
 * A photograph the owner supplies (docs/brand/image-prompts.md names each file). Until the file is in
 * public/images, the slot shows its stand-in: the brand's own material, never an empty wash.
 */
export function PhotoSlot({
  file,
  alt,
  hint,
  className = '',
  imgClassName = '',
  priority = false,
  children,
}: {
  /** File name in public/images, e.g. `hero-maintainer.jpg`. */
  file: string;
  alt: string;
  /** What the owner's picture should show, for whoever fills the slot. */
  hint: string;
  className?: string;
  imgClassName?: string;
  /** The hero's photograph is the largest paint: load it first. */
  priority?: boolean;
  /** The stand-in, shown while the file is missing. */
  children: ReactNode;
}) {
  // Checked on the server at render: a file dropped into public/images shows on the next request.
  const has = existsSync(join(process.cwd(), 'public', 'images', file));
  return (
    <div
      data-slot={file.replace(/\.\w+$/, '')}
      data-alt={hint}
      className={cn('relative overflow-hidden', className)}
    >
      {has ? (
        // eslint-disable-next-line @next/next/no-img-element -- owner-supplied photographs, sized by the slot
        <img
          src={`/images/${file}`}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          className={`absolute inset-0 size-full object-cover ${imgClassName}`}
        />
      ) : (
        children
      )}
    </div>
  );
}
