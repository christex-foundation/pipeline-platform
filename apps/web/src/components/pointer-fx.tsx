'use client';

import { useEffect } from 'react';

/**
 * One pointer listener for the whole site, mouse and trackpad only. Once a frame it:
 * - tells the background field where the pointer is (--fx/--fy), so nearby marks light up;
 * - gives the hovered [data-spotlight] element the pointer's position inside it (--sx/--sy) for its glow;
 * - pulls a hovered [data-magnetic] control a few pixels toward the pointer (the `translate` property, so it never
 *   fights the press scale on `transform`). Skipped for reduced motion.
 * No React state: everything goes straight to CSS variables.
 */
export function PointerFx() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    // The glow layer drifts with the field, so the pointer is measured against it, not the screen. The field only
    // exists on public pages, so it is looked up again after a navigation.
    let field: HTMLElement | null = null;
    let last: PointerEvent | null = null;
    let raf = 0;
    let magnet: HTMLElement | null = null;
    const clamp = (n: number, m: number) => Math.max(-m, Math.min(m, n));

    const frame = () => {
      raf = 0;
      if (!last) return;
      const { clientX: x, clientY: y } = last;
      const target = last.target instanceof Element ? last.target : null;
      if (!field?.isConnected) field = document.querySelector<HTMLElement>('.signal-field-glow');
      if (field) {
        const r = field.getBoundingClientRect();
        field.style.setProperty('--fx', `${x - r.left}px`);
        field.style.setProperty('--fy', `${y - r.top}px`);
      }
      const spot = target?.closest<HTMLElement>('[data-spotlight]');
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty('--sx', `${x - r.left}px`);
        spot.style.setProperty('--sy', `${y - r.top}px`);
      }
      const next = still.matches ? null : (target?.closest<HTMLElement>('[data-magnetic]') ?? null);
      if (magnet && magnet !== next) magnet.style.translate = '';
      magnet = next;
      if (next) {
        const r = next.getBoundingClientRect();
        const dx = clamp((x - r.left - r.width / 2) * 0.25, 6);
        const dy = clamp((y - r.top - r.height / 2) * 0.3, 4);
        next.style.translate = `${dx}px ${dy}px`;
      }
    };
    const move = (e: PointerEvent) => {
      last = e;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const leave = () => {
      last = null;
      field?.style.removeProperty('--fx');
      field?.style.removeProperty('--fy');
      if (magnet) magnet.style.translate = '';
      magnet = null;
    };
    addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
