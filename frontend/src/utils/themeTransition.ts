import type { MouseEvent } from 'react';
import { flushSync } from 'react-dom';

// Circle reveal adapted from Magic UI "animated-theme-toggler" (MIT, Copyright (c) Magic UI), via Atlas.
export function toggleThemeWithCircle(event: MouseEvent<HTMLElement>, applyTheme: () => void): void {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (typeof document.startViewTransition !== 'function' || reduceMotion) {
    applyTheme();
    return;
  }

  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const x = left + width / 2;
  const y = top + height / 2;
  const maxRadius = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  // Percentages, not px: Chrome mis-scales px clip-paths on fractional display scaling (Windows 125/150 %).
  const at = `${(x / w) * 100}% ${(y / h) * 100}%`;
  const radius = `${(maxRadius / (Math.hypot(w, h) / Math.SQRT2)) * 100}%`;

  const transition = document.startViewTransition(() => {
    flushSync(applyTheme);
  });
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0% at ${at})`, `circle(${radius} at ${at})`] },
        { duration: 500, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    })
    .catch(() => {});
}
