import { entryNow } from './nav';

// scroll positions live on the history entry they were scrolled in, so ‹ / back swipe returns to exactly where you were,
// while opening the same screen fresh later still starts at the top
const saved = new WeakMap<object, Map<string, number>>();
const refs = new Map<string, (el: HTMLElement | null) => void>();

/** a stable ref callback for a scroll container: restores its position on mount, and remembers it as it scrolls */
export const keepScroll = (id: string) => {
  let r = refs.get(id);
  if (r) return r;
  const off = new WeakMap<HTMLElement, () => void>();
  r = (el: HTMLElement | null) => {
    if (!el) return;
    off.get(el)?.();
    const at = saved.get(entryNow())?.get(id);
    if (at) { el.scrollTop = at; requestAnimationFrame(() => { if (Math.abs(el.scrollTop - at) > 2) el.scrollTop = at; }); }
    const on = () => { const e = entryNow(); (saved.get(e) ?? saved.set(e, new Map()).get(e)!).set(id, el.scrollTop); };
    el.addEventListener('scroll', on, { passive: true });
    off.set(el, () => el.removeEventListener('scroll', on));
  };
  refs.set(id, r);
  return r;
};
