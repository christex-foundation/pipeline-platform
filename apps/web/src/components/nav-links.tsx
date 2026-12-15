'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLayoutEffect, useRef, useState } from 'react';

type Item = { href: string; label: string; exact?: boolean };

const isActive = (path: string, i: Item) =>
  i.exact || i.href === '/' ? path === i.href : path.startsWith(i.href);

/**
 * Top-level links with a marigold marker that slides to the current section, and a soft highlight that glides from
 * link to link under the pointer. Both are 1px boxes moved and stretched by transform, never by width.
 */
export function NavLinks({ items, offset = -13 }: { items: Item[]; offset?: number }) {
  const path = usePathname();
  const list = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null);
  const [hover, setHover] = useState<{ x: number; w: number; y: number; h: number } | null>(null);
  const over = (li: HTMLElement) =>
    setHover({ x: li.offsetLeft, w: li.offsetWidth, y: li.offsetTop, h: li.offsetHeight });
  // More tabs past the right edge: fade that edge, so it reads as "scroll for more".
  const [more, setMore] = useState(false);
  const edge = () => {
    const l = list.current;
    setMore(!!l && l.scrollLeft + l.clientWidth < l.scrollWidth - 2);
  };
  useLayoutEffect(() => {
    // Measure the link's list item: the items are positioned (for the hover highlight), so the link's own
    // offsetLeft would be 0. Measure again once the web fonts have loaded, since they change every width.
    const measure = () => {
      const l = list.current;
      const li = l?.querySelector<HTMLElement>('[aria-current="page"]')?.parentElement;
      setBar(li ? { x: li.offsetLeft, w: li.offsetWidth } : null);
      // On a narrow screen the tabs scroll sideways: bring the current one into view.
      if (
        l &&
        li &&
        (li.offsetLeft < l.scrollLeft || li.offsetLeft + li.offsetWidth > l.scrollLeft + l.clientWidth)
      )
        l.scrollLeft = li.offsetLeft - 16;
      edge();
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
      className="relative isolate flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{
        paddingBottom: -offset,
        marginBottom: offset,
        maskImage: more
          ? 'linear-gradient(to right, var(--color-ink) calc(100% - 3rem), transparent)'
          : undefined,
      }}
      onScroll={edge}
      onPointerLeave={() => setHover(null)}
    >
      {items.map((i) => (
        <li key={i.href} className="relative" onPointerEnter={(e) => over(e.currentTarget)}>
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
        className="pointer-events-none absolute left-0 -z-10 w-px origin-left rounded-control bg-accent transition-[transform,opacity] duration-(--dur-short) ease-out"
        style={{
          top: hover?.y ?? 0,
          height: hover?.h ?? 0,
          transform: `translateX(${hover?.x ?? 0}px) scaleX(${hover?.w ?? 0})`,
          opacity: hover ? 1 : 0,
        }}
      />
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
