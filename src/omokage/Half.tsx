import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Mode } from './skins';

/** A half sheet: rises from the bottom, stays above the keyboard, closes on a tap outside or a pull down on its handle. */
export const Half = ({ mode, label, onClose, children }: { mode: Mode; label: string; onClose: () => void; children: ReactNode }) => {
  const [kb, setKb] = useState(0), [dy, setDy] = useState(0), [y0, setY0] = useState<number | null>(null);
  useEffect(() => {
    const v = window.visualViewport; if (!v) return;
    const f = () => { const k = window.innerHeight - v.height - v.offsetTop; setKb(k > 80 ? k : 0); };
    f(); v.addEventListener('resize', f); v.addEventListener('scroll', f);
    return () => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f); };
  }, []);
  return createPortal(
    <div className="omk half" data-mode={mode} role="dialog" aria-label={label} style={{ position: 'fixed', inset: 0, height: 'auto', zIndex: 110, background: 'none' }}>
      <div className="half-bg" onClick={onClose} />
      <div className="half-p" style={{ bottom: kb, paddingBottom: kb ? 14 : 'calc(14px + var(--bot))', transform: dy ? `translateY(${dy}px)` : undefined, transition: y0 == null ? 'transform .2s' : 'none' }}>
        <div className="half-h" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setY0(e.clientY); }} onPointerMove={e => { if (y0 != null) setDy(Math.max(0, e.clientY - y0)); }}
          onPointerUp={() => { setY0(null); if (dy > 70) onClose(); setDy(0); }} onPointerCancel={() => { setY0(null); setDy(0); }}><i /></div>
        {children}
      </div>
    </div>, document.body);
};
