'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLayoutEffect, useRef, useState } from 'react';

type Item = { href: string; label: string; exact?: boolean };

const isActive = (path: string, i: Item) =>
  i.exact || i.href === '/' ? path === i.href : path.startsWith(i.href);

/** Top-level links with a marigold marker that slides to the current section. */
export function NavLinks({ items, offset = -13 }: { items: Item[]; offset?: number }) {
  const path = usePathname();
  const list = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
    setBar(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
  }, [path]);
  return (
    // The underline sits `offset` px below the links. Padding takes the box down to it (and the negative margin
    // gives the space back), so the list overflows only sideways: otherwise overflow-x-auto makes it scroll vertically.
    <ul
      ref={list}
      className="relative flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ paddingBottom: -offset, marginBottom: offset }}
    >
      {items.map((i) => (
        <li key={i.href}>
          <Link
            href={i.href}
            aria-current={isActive(path, i) ? 'page' : undefined}
            className="block rounded-control px-3 py-2 text-sm pointer-coarse:py-3 whitespace-nowrap text-muted-foreground transition-colors duration-(--dur-micro) hover:text-foreground aria-[current=page]:text-foreground"
          >
            {i.label}
          </Link>
        </li>
      ))}
      <li
        aria-hidden
        className="pointer-events-none absolute left-0 h-0.5 w-px origin-left bg-primary transition-[transform,opacity] duration-(--dur-long) ease-out"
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
