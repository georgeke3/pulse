import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Atmos } from './Art';
import { keepCaret } from './caret';
import type { Mode } from './skins';

/** Full-screen sheet pinned to the visual viewport, so the keyboard never shoves the layout around.
 *  Always size from the visual viewport, never from 100dvh: dvh ignores the keyboard, and in some
 *  in-app browsers innerHeight shrinks with the keyboard while dvh stays full-screen, so a
 *  threshold check against innerHeight misses the keyboard and the sheet's bottom rows end up
 *  hidden behind it (bug #3 device QA). */
export const Sheet = ({ mode, children, still }: { mode: Mode; children: ReactNode; still?: boolean }) => {
  const [vv, setVv] = useState(() => ({ h: window.visualViewport?.height ?? window.innerHeight, top: window.visualViewport?.offsetTop ?? 0 }));
  const maxH = useRef(vv.h), box = useRef<HTMLDivElement>(null);
  // the keyboard makes a long text box shorter without scrolling it, which left the cursor below the edge (bug #88)
  useLayoutEffect(() => { if (!still) keepCaret(box.current); }, [vv.h, still]);
  useEffect(() => {
    if (still) return;
    const v = window.visualViewport;
    const f = () => {
      const h = Math.min(v ? v.height : window.innerHeight, window.innerHeight);
      maxH.current = Math.max(maxH.current, h);
      setVv({ h, top: v ? v.offsetTop : 0 });
      if (window.scrollY) window.scrollTo(0, 0);
    };
    // iOS sometimes reports the keyboard late (or only via window resize / focus), so re-measure
    // on those too, with a couple of delayed passes after focus while the keyboard animates in.
    const timers: number[] = [];
    const onFocus = () => { f(); timers.push(window.setTimeout(f, 120), window.setTimeout(() => { f(); keepCaret(box.current); }, 380)); };
    f();
    v?.addEventListener('resize', f); v?.addEventListener('scroll', f);
    window.addEventListener('resize', f); window.addEventListener('orientationchange', f);
    document.addEventListener('focusin', onFocus); document.addEventListener('focusout', onFocus);
    return () => {
      timers.forEach(clearTimeout);
      v?.removeEventListener('resize', f); v?.removeEventListener('scroll', f);
      window.removeEventListener('resize', f); window.removeEventListener('orientationchange', f);
      document.removeEventListener('focusin', onFocus); document.removeEventListener('focusout', onFocus);
    };
  }, [still]);
  const kb = !still && vv.h < maxH.current - 120;
  return createPortal(
    <div ref={box} className="omk omk-sheet" data-mode={mode} style={still ? { top: 0, bottom: 0, ['--sb' as string]: 'var(--bot)' } : { top: vv.top, bottom: 'auto', height: vv.h, ['--sb' as string]: kb ? '0px' : 'var(--bot)', boxShadow: kb ? '0 380px 0 0 var(--ground)' : undefined /* the page behind must not show around the keyboard's toolbar */ }}>
      <Atmos mode={mode} />
      <div style={{ position: 'relative', zIndex: 1, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', paddingTop: 'calc(var(--top) + 10px)' }}>{children}</div>
    </div>,
    document.body,
  );
};
