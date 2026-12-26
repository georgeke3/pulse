// Future's front page: capsules as painted icons in two groups. Tap opens one; hold edits, moves or archives it, and hold then drag puts it inside another.
// The bar at the thumb sorts the inbox and saves something new.
import { useRef, useState } from 'react';
import { GROUPS, groupOf, type Group } from './cats';
import { artUrl, iconOf, paperOf } from './capIcons';
import { haptic } from './haptics';
import { useImg } from './images';
import { imgsOf, type Item } from './items';
import { isArchived } from './looks';
import { keepScroll } from './scrollKeep';
import { CRIMSON, INK2 } from './skins';
import { classify, gistOf } from './tiles';
import { zoomFrom } from './zoom';

let blockScroll = false;   // while a capsule is held, the finger moves it and not the page
if (typeof document !== 'undefined') document.addEventListener('touchmove', e => { if (blockScroll && e.cancelable) e.preventDefault(); }, { passive: false });

const FULL = 'omk_future_full';
const readFull = (): Record<string, boolean> => { try { return JSON.parse(localStorage.getItem(FULL) || '{}'); } catch { return {}; } };

/** One inbox thing as a small paper in the fan. */
const Leaf = ({ i, k, n }: { i: Item; k: number; n: number }) => {
  const a = classify(i), local = useImg(imgsOf(i)[0]?.id, 'thumb');
  const src = local ?? (a.link?.kind === 'tweet' ? a.link.photos?.[0]?.url : a.link?.image) ?? (a.kind === 'web-image' ? a.url : null), mid = (n - 1) / 2;
  return <span className="fh-leaf" style={{ transform: `translateX(${(k - mid) * 13}px) rotate(${(k - mid) * 13}deg)`, zIndex: k === Math.floor(mid) ? 3 : 1 }}>{src ? <img src={src} alt="" referrerPolicy="no-referrer" draggable={false} onError={e => { e.currentTarget.style.visibility = 'hidden'; }} /> : <span className="serif">{gistOf(i).slice(0, 34)}</span>}</span>;
};

export const FutureHome = ({ caps, inbox, news, holds, onOpen, onArchive, onEdit, onPut, onMove, onSort, onAdd, links }: {
  caps: Item[]; inbox: Item[]; news: (c: Item) => number; holds: (c: Item) => boolean; onPut: (c: Item, to: Item) => void; onMove: (c: Item) => void; onOpen: (c: Item) => void; onArchive: (c: Item, off: boolean) => void; onEdit: (c: Item) => void;
  onSort: () => void; onAdd: () => void; links: { label: string; go: () => void }[];
}) => {
  const [full, setFull] = useState(readFull);
  const [held, setHeld] = useState<{ id: string; x: number; y: number } | null>(null);
  const press = useRef<{ t: number; x: number; y: number } | null>(null), skip = useRef(0);
  const stop = () => { if (press.current) clearTimeout(press.current.t); press.current = null; };
  const flip = (g: Group) => { haptic(6); const f = { ...full, [g]: !full[g] }; setFull(f); try { localStorage.setItem(FULL, JSON.stringify(f)); } catch { /* private */ } };
  const down = (c: Item) => (e: React.PointerEvent) => {
    stop(); const el = e.currentTarget as HTMLElement;
    const x = e.clientX, y = e.clientY, pid = e.pointerId;
    press.current = { x, y, t: window.setTimeout(() => { blockScroll = true; lift.current = { id: c.id, x, y, sc: scr.current?.scrollTop ?? 0, on: false, over: null, el }; try { el.setPointerCapture(pid); } catch { /* already up */ } const r = el.getBoundingClientRect(); skip.current = Date.now(); haptic(12); setHeld({ id: c.id, x: r.left + r.width / 2, y: r.top }); }, 420) };
  };
  // held, then moved: the capsule comes along with the finger, and letting go over another puts it inside
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; over: string | null } | null>(null);
  const lift = useRef<{ id: string; x: number; y: number; sc: number; on: boolean; over: string | null; el: HTMLElement } | null>(null), scr = useRef<HTMLElement | null>(null);
  const [box] = useState(() => (el: HTMLElement | null) => { scr.current = el; keepScroll('future:home')(el); });   // one stable ref, so the scroll is only restored on arrival
  const move = (e: React.PointerEvent) => {
    const p = press.current, l = lift.current;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) stop();
    if (!l) return;
    const dx = e.clientX - l.x, dy = e.clientY - l.y;
    if (!l.on) { if (Math.hypot(dx, dy) < 12) return; l.on = true; setHeld(null); }
    const sc = scr.current, r = sc?.getBoundingClientRect();
    if (sc && r) { if (e.clientY < r.top + 50) sc.scrollTop -= 7; else if (e.clientY > window.innerHeight - 190) sc.scrollTop += 7; }
    let over: string | null = null;
    document.querySelectorAll<HTMLElement>('.fh-c:not(.off)').forEach(el => { if (el === l.el) return; const o = el.querySelector('.fh-o')!.getBoundingClientRect(); if (Math.hypot(e.clientX - o.left - o.width / 2, e.clientY - o.top - o.height / 2) < 36) over = el.dataset.cap!; });
    if (over !== l.over) { l.over = over; if (over) haptic(10); }
    setDrag({ id: l.id, dx, dy: dy + (sc ? sc.scrollTop - l.sc : 0), over });
  };
  const drop = (cancel?: boolean) => {
    stop(); const l = lift.current; lift.current = null; blockScroll = false; if (!l) return;
    skip.current = Date.now(); setDrag(null);
    const c = caps.find(x => x.id === l.id), to = caps.find(x => x.id === l.over);
    if (l.on && !cancel && c && to) { haptic(14); onPut(c, to); }
  };
  const heldCap = held && caps.find(c => c.id === held.id);
  return <>
    <div ref={box} className="scroll grow fh" onScroll={() => { stop(); if (held) setHeld(null); }}>
      {GROUPS.map(g => {
        const all = caps.filter(c => groupOf(c) === g.k), live = all.filter(c => !isArchived(c)), off = all.filter(isArchived);
        if (!all.length) return null;
        return <section key={g.k}>
          <button className="fh-h" onClick={() => off.length && flip(g.k)} aria-expanded={off.length ? !!full[g.k] : undefined}><h2>{g.label}</h2>{off.length > 0 && <span>{full[g.k] ? 'Fewer' : `All ${all.length}`}</span>}</button>
          <div className="fh-g">
            {[...live, ...(full[g.k] ? off : [])].map(c => { const n = isArchived(c) ? 0 : news(c);
              return <button key={c.id} data-cap={c.id} className={`fh-c${isArchived(c) ? ' off' : ''}${held?.id === c.id ? ' held' : ''}${drag?.id === c.id ? ' lift' : ''}${drag?.over === c.id ? ' into' : ''}${holds(c) ? ' more' : ''}`} style={drag?.id === c.id ? { transform: `translate(${drag.dx}px, ${drag.dy}px) scale(${drag.over ? .6 : 1.08})` } : undefined} onContextMenu={e => e.preventDefault()}
                onPointerDown={down(c)} onPointerMove={move} onPointerUp={() => drop()} onPointerCancel={() => drop(true)}
                onClick={e => { if (Date.now() - skip.current < 700) return; haptic(6); zoomFrom(e.currentTarget.querySelector('.fh-o')); onOpen(c); }}>
                <span className="fh-w">{n > 0 && <span className="moon" aria-label={`${n} new`}><b>{n}</b></span>}<span className="fh-o" style={{ background: paperOf(c) }}><img src={artUrl(iconOf(c))} alt="" draggable={false} /></span></span>
                <span className="fh-n">{c.title || 'Untitled'}</span>
              </button>; })}
          </div>
        </section>; })}
      <div className="fh-l">{links.map(l => <button key={l.label} className="press" onClick={l.go}>{l.label}</button>)}</div>
    </div>
    <div className="fh-bar">
      <button className="press fh-s" disabled={!inbox.length} onClick={() => { haptic(8); onSort(); }}>
        {inbox.length ? <><span className="fh-fan">{inbox.slice(0, 3).map((i, k, l) => <Leaf key={i.id} i={i} k={k} n={l.length} />)}</span><span className="serif">{inbox.length} to sort</span></> : <span className="it" style={{ color: INK2, paddingLeft: 24 }}>all sorted</span>}
      </button>
      <button className="press" aria-label="Save something" onClick={onAdd} style={{ width: 50, height: 50, margin: 6, borderRadius: '50%', background: CRIMSON, color: '#fff', fontSize: 27, fontWeight: 300, flex: 'none' }}>+</button>
    </div>
    {held && heldCap && <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 30 }} onPointerDown={() => { if (Date.now() - skip.current > 350) setHeld(null); }} />
      <div className="fh-pop" style={{ left: Math.max(150, Math.min(window.innerWidth - 150, held.x)), top: Math.max(70, held.y - 56) }}>
        <button onClick={() => { setHeld(null); onEdit(heldCap); }}>Edit</button><i /><button onClick={() => { setHeld(null); onMove(heldCap); }}>Put in…</button><i /><button onClick={() => { haptic(10); setHeld(null); onArchive(heldCap, !isArchived(heldCap)); }}>{isArchived(heldCap) ? 'Bring back' : 'Archive'}</button>
      </div>
    </>}
  </>;
};
