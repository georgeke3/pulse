// Where the last tapped icon sits, so what it opens can grow out of that spot.
let at: { x: number; y: number } | null = null;
export const zoomFrom = (el: Element | null) => { const r = el?.getBoundingClientRect(); at = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
export const takeZoom = () => { const a = at; at = null; return a; };
export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Grow an element out of the tapped icon, once. */
export const growIn = (el: HTMLElement | null) => {
  const a = takeZoom(); if (!el || !a || calm()) return;
  const r = el.getBoundingClientRect(), x = a.x - r.left, y = a.y - r.top, R = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + 40;
  el.animate([{ clipPath: `circle(28px at ${x}px ${y}px)`, opacity: .4 }, { opacity: 1, offset: .3 }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)' });
};
