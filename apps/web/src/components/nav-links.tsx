'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useId, useLayoutEffect, useRef, useState } from 'react';

type Item = { href: string; label: string; exact?: boolean };

const isActive = (path: string, i: Item) =>
  i.exact || i.href === '/' ? path === i.href : path.startsWith(i.href);

/**
 * Top-level links with a marigold marker that slides to the current section, and a soft highlight that glides from
 * link to link under the pointer (a shared layout animation, so it moves by transform).
 */
export function NavLinks({ items, offset = -13 }: { items: Item[]; offset?: number }) {
  const path = usePathname();
  const list = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const glide = useId();
  useLayoutEffect(() => {
    // Measure the link's list item: the items are positioned (for the hover highlight), so the link's own
    // offsetLeft would be 0. Measure again once the web fonts have loaded, since they change every width.
    const measure = () => {
      const li = list.current?.querySelector<HTMLElement>('[aria-current="page"]')?.parentElement;
      setBar(li ? { x: li.offsetLeft, w: li.offsetWidth } : null);
    };
    measure();
    let live = true;
    void document.fonts.ready.then(() => live && measure());
    return () => {
      live = false;
    };
  }, [path]);
  return (
    // The underline sits `offset` px below the links. Padding takes the box down to it (and the negative margin
    // gives the space back), so the list overflows only sideways: otherwise overflow-x-auto makes it scroll vertically.
    <ul
      ref={list}
      className="relative flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ paddingBottom: -offset, marginBottom: offset }}
      onPointerLeave={() => setHover(null)}
    >
      {items.map((i) => (
        <li key={i.href} className="relative" onPointerEnter={() => setHover(i.href)}>
          {hover === i.href && (
            <motion.span
              aria-hidden
              layoutId={glide}
              className="absolute inset-0 rounded-control bg-accent"
              transition={{ type: 'spring', stiffness: 500, damping: 40 }}
            />
          )}
          <Link
            href={i.href}
            aria-current={isActive(path, i) ? 'page' : undefined}
            className="relative block rounded-control px-3 py-2 text-sm pointer-coarse:py-3 whitespace-nowrap text-muted-foreground transition-colors duration-(--dur-micro) hover:text-foreground aria-[current=page]:text-foreground"
          >
            {i.label}
          </Link>
        </li>
      ))}
      <li
        aria-hidden
        className="nav-marker pointer-events-none absolute left-0 h-0.5 w-px origin-left bg-primary transition-[transform,opacity] duration-(--dur-long) ease-out"
        // A 1px bar scaled to the link's width: only transform moves, never width.
        style={{
          bottom: 0,
          transform: `translateX(${bar?.x ?? 0}px) scaleX(${bar?.w ?? 0})`,
          opacity: bar ? 1 : 0,
        }}
      />
    </ul>
  );
}
