import { navLabels, useNavState } from './nav';
import { keepScroll } from './scrollKeep';
import { Drg, Sym, DrgFit } from './Sym';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Belt, Fly } from './Art';
import { addImage, copyImages, dropImages, useImg, type ImgRef } from './images';
import { imgsOf, useItems, type Item } from './items';
import { CRIMSON, INK, INK2, SKY, ago, fromDstr, todayStr } from './skins';
import { Typing } from './Typing';
import { Viewer, type Shot } from './Viewer';
import { PinEdit } from './PinEdit';
import { useUnfurl } from './link';
import { INBOX, ROOT, TRASH as TRASH_ID, descendants, isCapsule, nameOf, ordered, parentOf, pathTo, sortKey, useCapsuleMigration } from './capsules';
import { SIZES, TileBody, classify, gistOf, sizeOf, type Env, type Size } from './tiles';
import { ArtifactPage, ArtifactSheet, FileRow, MoveSheet, copyArtifacts } from './CapsuleSheets';
import { haptic } from './haptics';
import { Curated, useCuratedCount } from './Curated';
import { CATS, catOf, type Cat } from './cats';

export const TRASH = TRASH_ID;
const KEEP_DAYS = 30;
const FADE = 'linear-gradient(to bottom, transparent 0, #000 16px, #000 calc(100% - 28px), transparent 100%)';

const HK = 'omokage_resurface_seen';
const RK = 'omk_recent_caps';
const recentCaps = (): string[] => { try { return JSON.parse(localStorage.getItem(RK) || '[]'); } catch { return []; } };
const noteCap = (id: string) => { try { localStorage.setItem(RK, JSON.stringify([id, ...recentCaps().filter(x => x !== id)].slice(0, 12))); } catch { /* full */ } };
const URL_RE = /(https?:\/\/[^\s]+)/i;

const Decor = () => (
  <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0 }} viewBox="0 0 393 740" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <Belt d="M-30 660 C 90 600, 200 640, 290 550 S 400 370, 450 340" c={CRIMSON} w={4} o={.3} stitch={false} />
    <path d="M352 362 L400 346 L384 374 L402 394Z" fill={CRIMSON} opacity=".75" />
    <Fly x={318} y={540} s={.8} c={SKY} o={.9} st="glow" /><Fly x={352} y={512} s={.6} c={SKY} o={.8} st="glow" d={1} />
    <Fly x={290} y={518} s={.45} c={SKY} o={.7} st="glow" d={2} /><Fly x={372} y={552} s={.4} c={SKY} o={.6} st="glow" d={.6} />
  </svg>
);
const Capture = ({ label, onTap, onPhotos }: { label: string; onTap: () => void; onPhotos: (f: File[]) => void }) => (
  <div className="pill-input" style={{ position: 'relative', flex: 'none', width: '100%', gap: 6 }}>
    <button className="press it" onClick={onTap} style={{ fontSize: 15.5, color: INK2, flex: 1, textAlign: 'left', height: '100%' }}>{label}</button>
    <label className="press" aria-label="Add photos" style={{ width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', boxShadow: 'inset 0 0 0 1px rgba(43,50,71,.2)', cursor: 'pointer' }}>
      <input type="file" accept="image/*" multiple hidden onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) onPhotos(f); }} />
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5" /><circle cx="7.2" cy="8" r="1.4" /><path d="M3 14.5l4.2-4 3.2 3 2.4-2.2 4.2 4" /></svg>
    </label>
    <button className="press" aria-label="Write" onClick={onTap} style={{ width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', background: CRIMSON, color: '#fff', fontSize: 22, fontWeight: 300 }}>+</button>
  </div>
);

const Tile = ({ r, label, onClick, cover = true, ratio }: { r: ImgRef; label?: string; onClick: () => void; cover?: boolean; ratio?: number }) => {
  const u = useImg(r.id, 'thumb');
  return (
    <button onClick={e => { e.stopPropagation(); onClick(); }} aria-label="Open photo" style={{ aspectRatio: ratio ? String(ratio) : cover ? '1' : undefined, position: 'relative' }}>
      {u && <img src={u} alt="" draggable={false} />}
      {label && <span className="more">{label}</span>}
    </button>
  );
};
const Mini = ({ id, s }: { id: string; s: number }) => { const u = useImg(id, 'thumb'); return <span style={{ width: s, height: s, borderRadius: 6, overflow: 'hidden', background: 'rgba(43,50,71,.08)', flex: 'none' }}>{u && <img src={u} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}</span>; };

/** Photos on a pinned card: one photo keeps its shape; several tile up to four, with +N on the last. */
const Pics = ({ item, onOpen }: { item: Item; onOpen: (k: number) => void }) => {
  const im = imgsOf(item); if (!im.length) return null;
  const show = im.slice(0, 4), extra = im.length - show.length;
  const ratio = im.length === 1 ? Math.max(.75, Math.min(1.5, im[0].w / im[0].h)) : undefined;
  return (
    <div className="pic" style={{ gridTemplateColumns: im.length === 1 ? '1fr' : '1fr 1fr' }}>
      {show.map((r, k) => <Tile key={r.id} r={r} ratio={ratio} onClick={() => onOpen(k)} label={extra > 0 && k === show.length - 1 ? `+${extra + 1}` : undefined} />)}
      {im.length === 1 && im[0].cap && <div className="it" style={{ fontSize: 12, color: INK2, padding: '4px 4px 0' }}>{im[0].cap}</div>}
    </div>
  );
};
const shotsOf = (list: Item[]): Shot[] => list.flatMap(i => imgsOf(i).map(r => ({ ref: r, text: r.cap || i.body.replace(URL_RE, '').trim(), day: i.day })));
const Grid = ({ shots, onOpen }: { shots: Shot[]; onOpen: (k: number) => void }) => {
  const [sel, setSel] = useState<Set<string> | null>(null);
  const [note, setNote] = useState('');
  const flip = (id: string) => setSel(v => { const n = new Set(v); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const copy = () => {
    const ids = shots.filter(s => sel?.has(s.ref.id)).map(s => s.ref.id);
    if (!ids.length) return;
    setNote('Copying…');
    copyImages(ids).then(r => { setNote(r === 'copied' ? `Copied ${ids.length}` : 'Shared'); setSel(null); }, () => setNote('Couldn’t copy')).finally(() => setTimeout(() => setNote(''), 2200));
  };
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 18, padding: '2px 24px 8px', margin: '0 -24px' }}>
        {note && <span className="caps" style={{ marginRight: 'auto' }}>{note}</span>}
        {sel ? <>
          <button className="press caps" onClick={() => setSel(sel.size === shots.length ? new Set() : new Set(shots.map(s => s.ref.id)))}>{sel.size === shots.length ? 'none' : 'all'}</button>
          <button className="press caps" onClick={copy} disabled={!sel.size} style={{ opacity: sel.size ? 1 : .4 }}>Copy {sel.size || ''}</button>
          <button className="press caps" onClick={() => setSel(null)}>done</button>
        </> : <button className="press caps" onClick={() => setSel(new Set())}>select</button>}
      </div>
      <div className="pg">{shots.map((s, k) => (
        <span key={s.ref.id} style={{ position: 'relative', display: 'block' }}>
          <Tile r={s.ref} onClick={() => (sel ? flip(s.ref.id) : onOpen(k))} />
          {sel && <span style={{ position: 'absolute', right: 6, top: 6, width: 22, height: 22, borderRadius: 11, display: 'grid', placeItems: 'center', fontSize: 13, pointerEvents: 'none', background: sel.has(s.ref.id) ? '#2B3247' : 'rgba(255,255,255,.7)', color: '#fff', boxShadow: 'inset 0 0 0 1.5px #fff' }}>{sel.has(s.ref.id) ? '✓' : ''}</span>}
        </span>
      ))}</div>
    </>
  );
};


const GAP = 10;
/** Pinch steps: growing or shrinking a tile one snap size at a time; the stronger axis of the pinch picks wide vs tall. */
const GROW: Record<Size, (x: boolean) => Size> = { s: x => (x ? 'w' : 'sq'), w: () => 'l', sq: x => (x ? 'l' : 't'), t: () => 'l', l: () => 'h', h: () => 'h' };
const SHRINK: Record<Size, (x: boolean) => Size> = { h: () => 'l', l: x => (x ? 'sq' : 'w'), t: () => 'sq', sq: () => 's', w: () => 's', s: () => 's' };
let blockScroll = false;
if (typeof document !== 'undefined') document.addEventListener('touchmove', e => { if (blockScroll) e.preventDefault(); }, { passive: false });

/**
 * The capsule grid: four square columns; each tile spans its snap size and the grid packs densely, so there are never holes.
 * Tap opens (a real click, so a scroll never opens anything). Hold picks a tile up: let go to select it, or drag to move it;
 * the others slide out of the way. While holding (or in select mode), pinch a tile with two fingers to step its size.
 */
const CapsuleGrid = ({ list, env, sel, onTap, onLong, onReorder, onResize, onDrop, lead, tail }: {
  list: Item[]; env: Env; sel: Set<string> | null; onTap: (id: string) => void; onLong: (id: string) => void;
  onReorder: (ids: string[]) => void; onResize: (id: string, s: Size) => void; onDrop: (id: string, into: string) => void; lead?: React.ReactNode; tail?: React.ReactNode;
}) => {
  const ref = useRef<HTMLDivElement>(null), [cell, setCell] = useState(80);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const fit = () => setCell(Math.max(40, (el.clientWidth - 3 * GAP) / 4));
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  const [preview, setPreview] = useState<string[] | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [into, setInto] = useState<string | null>(null); const intoR = useRef<string | null>(null);
  const aim = (t: string | null) => { if (intoR.current === t) return; intoR.current = t; setInto(t); if (t) haptic(10); };
  const els = useRef(new Map<string, HTMLDivElement>());
  const g = useRef<{ id: string; pid: number; x0: number; y0: number; x: number; y: number; ox: number; oy: number; sc: number; timer: number; live: boolean; moved: boolean; last: number } | null>(null);
  const pinch = useRef<{ id: string; dx: number; dy: number; d: number } | null>(null);
  const suppressClick = useRef(0);
  const scroller = () => ref.current?.closest('.scroll') as HTMLElement | null;

  const byId = new Map(list.map(i => [i.id, i]));
  const shown = (preview ?? list.map(i => i.id)).map(id => byId.get(id)).filter((i): i is Item => !!i);
  const layoutKey = shown.map(i => `${i.id}:${String(i.meta?.size ?? '')}`).join('|');

  // FLIP: whenever tiles change place or size, they glide from where they were
  const prev = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const next = new Map<string, { x: number; y: number }>();
    for (const [id, el] of els.current) {
      if (!el.isConnected) { els.current.delete(id); continue; }
      const p = { x: el.offsetLeft, y: el.offsetTop }; next.set(id, p);
      const o = prev.current.get(id);
      if (o && id !== dragId && (o.x !== p.x || o.y !== p.y)) {
        el.style.transition = 'none'; el.style.transform = `translate(${o.x - p.x}px, ${o.y - p.y}px)`;
        void el.offsetWidth;
        el.style.transition = 'transform .32s cubic-bezier(.2,.8,.2,1)'; el.style.transform = '';
      }
    }
    prev.current = next;
    place();
  }, [layoutKey, cell]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Keep the held tile under the finger, wherever its slot has moved to. */
  const place = () => {
    const d = g.current, el = d && els.current.get(d.id); if (!d || !d.live || !el) return;
    const sc = scroller()?.scrollTop ?? 0;
    el.style.transition = 'none';
    el.style.transform = `translate(${d.x - d.x0 - (el.offsetLeft - d.ox)}px, ${d.y - d.y0 - (el.offsetTop - d.oy) + (sc - d.sc)}px) scale(${intoR.current ? .62 : 1.04})`;
  };
  const autoScroll = useRef(0);
  const tickScroll = () => {
    const d = g.current, sc = scroller(); if (!d || !d.live || !sc) { autoScroll.current = 0; return; }
    const r = sc.getBoundingClientRect(), edge = 70, v = d.y < r.top + edge ? -(r.top + edge - d.y) / 6 : d.y > r.bottom - edge - 60 ? (d.y - (r.bottom - edge - 60)) / 6 : 0;
    if (v) { sc.scrollTop += v; place(); hover(); }
    autoScroll.current = requestAnimationFrame(tickScroll);
  };
  /** Which tile is under the finger: the held one takes its place. */
  const hover = () => {
    const d = g.current; if (!d) return;
    const under = document.elementsFromPoint(d.x, d.y);
    // over the middle of a capsule (or the Inbox): drop it in, instead of swapping places
    const cap = under.map(e => (e as HTMLElement).closest?.('[data-drop]') as HTMLElement | null).find(e => e && e.dataset.drop !== d.id && e.dataset.pin !== d.id);
    if (cap) {
      const r = cap.getBoundingClientRect(), mx = r.width * .22, my = r.height * .22;
      const mid = cap.dataset.pin ? d.x > r.left + mx && d.x < r.right - mx && d.y > r.top + my && d.y < r.bottom - my : true;
      if (mid) { aim(cap.dataset.drop!); place(); return; }
    }
    if (intoR.current) { aim(null); place(); }
    if (Date.now() - d.last < 160) return;
    const hit = under.map(e => (e as HTMLElement).closest?.('[data-pin]') as HTMLElement | null).find(e => e && e.dataset.pin !== d.id);
    const over = hit?.dataset.pin; if (!over) return;
    const order = preview ?? list.map(i => i.id), from = order.indexOf(d.id), to = order.indexOf(over);
    if (from < 0 || to < 0 || from === to) return;
    const n = [...order]; n.splice(from, 1); n.splice(to, 0, d.id);
    d.last = Date.now(); setPreview(n); haptic(4);
  };

  const end = () => {
    const d = g.current; g.current = null; blockScroll = false; cancelAnimationFrame(autoScroll.current);
    if (!d) return;
    clearTimeout(d.timer);
    const el = els.current.get(d.id);
    if (d.live) {
      suppressClick.current = Date.now();
      const target = intoR.current; aim(null);
      if (el) { el.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1)'; el.style.transform = ''; }
      if (target) onDrop(d.id, target);
      else if (preview && preview.join() !== list.map(i => i.id).join()) onReorder(preview);
      else if (!d.moved) onLong(d.id);   // held and let go without moving: select it
      setPreview(null); setDragId(null);
    }
  };

  const handlers = (id: string) => ({
    ref: (el: HTMLDivElement | null) => { if (el) els.current.set(id, el); },
    onClick: () => { if (Date.now() - suppressClick.current < 450 || pinch.current) return; onTap(id); },
    onPointerDown: (e: React.PointerEvent) => {
      if (g.current || pinch.current || e.button > 0) { if (g.current) { clearTimeout(g.current.timer); if (!g.current.live) g.current = null; } return; }
      const el = e.currentTarget as HTMLDivElement, pid = e.pointerId;
      const timer = window.setTimeout(() => {
        const d = g.current; if (!d || d.id !== id) return;
        d.live = true; blockScroll = true; suppressClick.current = Date.now();
        haptic(12); setDragId(id);
        try { el.setPointerCapture(pid); } catch { /* already released */ }
        place(); autoScroll.current = requestAnimationFrame(tickScroll);
      }, 380);
      g.current = { id, pid, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, ox: el.offsetLeft, oy: el.offsetTop, sc: scroller()?.scrollTop ?? 0, timer, live: false, moved: false, last: 0 };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = g.current; if (!d || d.pid !== e.pointerId) return;
      d.x = e.clientX; d.y = e.clientY;
      if (!d.live) { if (Math.hypot(d.x - d.x0, d.y - d.y0) > 8) { clearTimeout(d.timer); g.current = null; } return; }
      if (!d.moved && Math.hypot(d.x - d.x0, d.y - d.y0) < 6) return;
      d.moved = true; place(); hover();
    },
    onPointerUp: end,
    onPointerCancel: () => { if (g.current && !g.current.live) { clearTimeout(g.current.timer); g.current = null; } else end(); },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  // two-finger pinch on a tile steps its size (touch events, so the page itself never zooms or scrolls meanwhile)
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const tileAt = (t: Touch) => (document.elementFromPoint(t.clientX, t.clientY) as HTMLElement | null)?.closest?.('[data-pin]') as HTMLElement | null;
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      const [a, b] = [e.touches[0], e.touches[1]], tile = tileAt(a) || tileAt(b), id = tile?.dataset.pin;
      if (!id || !(sel || g.current?.live)) return;
      e.preventDefault();
      if (g.current) { clearTimeout(g.current.timer); const live = g.current.live; if (live) end(); else g.current = null; }
      pinch.current = { id, dx: Math.abs(a.clientX - b.clientX), dy: Math.abs(a.clientY - b.clientY), d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) };
      blockScroll = true;
    };
    const move = (e: TouchEvent) => {
      const p = pinch.current; if (!p || e.touches.length < 2) return;
      e.preventDefault();
      const [a, b] = [e.touches[0], e.touches[1]], dx = Math.abs(a.clientX - b.clientX), dy = Math.abs(a.clientY - b.clientY), d = Math.hypot(dx, dy), r = d / Math.max(1, p.d);
      if (r < 1.35 && r > .74) return;
      const it = list.find(i => i.id === p.id); if (!it) return;
      const cur = sizeOf(classify(it), env), horiz = Math.abs(dx - p.dx) > Math.abs(dy - p.dy);
      const nx = (r > 1 ? GROW : SHRINK)[cur](horiz);
      pinch.current = { ...p, dx, dy, d };
      if (nx !== cur) { onResize(p.id, nx); haptic(10); }
    };
    const stop = (e: TouchEvent) => { if (pinch.current && e.touches.length < 2) { pinch.current = null; blockScroll = false; suppressClick.current = Date.now(); } };
    el.addEventListener('touchstart', start, { passive: false }); el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', stop); el.addEventListener('touchcancel', stop);
    return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', stop); el.removeEventListener('touchcancel', stop); };
  }); // re-bound each render so it sees the current list and sizes

  return (
    <div ref={ref} className={sel ? 'cgrid selecting' : 'cgrid'} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gridAutoRows: cell, gap: GAP, gridAutoFlow: 'row dense' }}>
      {lead}
      {shown.map((i, k) => {
        const a = classify(i), s: Size = sizeOf(a, env), [c, r] = SIZES[s], on = !!sel?.has(i.id), held = dragId === i.id;
        return (
          <div key={i.id} data-pin={i.id} data-drop={a.kind === 'capsule' ? i.id : undefined} data-kind={a.kind} data-size={s} className={`ctile${on ? ' sel' : ''}${held ? ' held' : ''}${into === i.id ? ' drop' : ''}${held && into ? ' into' : ''}`} role="button" aria-label={gistOf(i)} aria-pressed={sel ? on : undefined}
            style={{ gridColumn: `span ${c}`, gridRow: `span ${r}`, animation: preview || dragId ? undefined : `enter .4s ${Math.min(k, 10) * 30}ms both` }} {...handlers(i.id)}>
            <TileBody a={a} size={s} />
            {sel && <span className="ccheck" aria-hidden="true">{on ? '✓' : ''}</span>}
          </div>
        );
      })}
      {tail}
    </div>
  );
};

export const Future = () => {
  const { items, add, put, remove, update } = useItems();
  const [board, setBoard] = useNavState<string | null>('future.board', null);
  const here = board ?? ROOT;
  const [typing, setTyping] = useNavState('future.compose', false);
  const [focusId] = useNavState<string | null>('future.focus', null);
  useEffect(() => { if (!focusId) return; const t = setTimeout(() => document.querySelector(`[data-pin="${focusId}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [seen, setSeen] = useState(() => localStorage.getItem(HK));
  const [view, setView] = useNavState<{ shots: Shot[]; start: number } | null>('future.view', null);
  const [allPhotos, setAllPhotos] = useNavState('future.allPhotos', false);
  const [editing, setEditing] = useNavState<Item | null>('future.editing', null);
  const [pageId, setPageId] = useNavState<string | null>('future.page', null);
  const [sheetId, setSheetId] = useNavState<string | null>('future.sheet', null);
  const [moving, setMoving] = useNavState<string[] | null>('future.move', null);
  const [curated, setCurated] = useNavState<boolean | string | string[]>('future.curated', false);
  const [catView, setCatView] = useNavState<Cat | 'unsorted' | null>('future.cat', null);
  const [boardF, setBoardF] = useState<string | null>(null);
  useEffect(() => { setBoardF(null); }, [catView]);
  const cur = useCuratedCount(!!curated);   // count again when the queue closes, since he may have kept or passed something
  const [pre, setPre] = useState<ImgRef[]>([]);
  const [sel, setSel] = useState<Set<string> | null>(null);
  const [naming, setNaming] = useState<null | 'new' | 'from-sel' | 'rename'>(null);
  const [sure, setSure] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  useEffect(() => { setSel(null); setNaming(null); setSure(null); }, [here]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t); }, [toast]);

  useCapsuleMigration(items, put, update);
  const all = useMemo(() => items.filter(i => i.kind === 'future'), [items]);
  const byId = useMemo(() => new Map(all.map(i => [i.id, i])), [all]);
  const trash = all.filter(i => i.board === TRASH).sort((a, b) => String(b.meta?.trashedAt ?? '').localeCompare(String(a.meta?.trashedAt ?? '')));
  // things inside a trashed capsule go with it (they come back when it's restored)
  const hidden = useMemo(() => { const h = new Set<string>(); for (const c of all) if (c.board === TRASH && isCapsule(c)) descendants(c.id, all).forEach(x => x !== c.id && h.add(x)); return h; }, [all]);
  const mine = all.filter(i => i.board !== TRASH && !hidden.has(i.id));
  for (const c of mine) if (isCapsule(c)) navLabels.set(c.id, c.title || 'Untitled');
  navLabels.set(INBOX, 'Inbox');
  useUnfurl(mine, (id, meta) => update(id, { meta }));
  const kids = (id: string) => mine.filter(i => parentOf(i) === id);
  /** curated pages whose source is this capsule or anything inside it */
  const pagesIn = (id: string): string[] => { const out: string[] = []; const seen = new Set<string>(); const walk = (x: string) => { if (seen.has(x)) return; seen.add(x); const p = cur.map.get(x); if (p) out.push(p); kids(x).forEach(k => walk(k.id)); }; walk(id); return out; };
  const openPages = (ids: string[]) => setCurated(ids.length === 1 ? ids[0] : ids);
  const exists = here === ROOT || here === INBOX || here === TRASH || (byId.has(here) && !hidden.has(here) && byId.get(here)!.board !== TRASH);
  useEffect(() => { if (!exists) setBoard(null, 'replace'); }, [exists]); // eslint-disable-line react-hooks/exhaustive-deps

  const takePhotos = async (files: File[]) => { const got: ImgRef[] = []; for (const f of files) { try { got.push(await addImage(f)); } catch { /* skip unreadable */ } } if (got.length) { setPre(got); setTyping(true); } };
  const openPic = (list: Item[], item: Item, k: number) => { let start = k; for (const x of list) { if (x.id === item.id) break; start += imgsOf(x).length; } setView({ shots: shotsOf(list), start }); };

  // deleting moves to the trash (restorable for 30 days); a capsule takes its contents with it
  const toTrash = (i: Item) => update(i.id, { board: TRASH, meta: { ...(i.meta ?? {}), trashedFrom: parentOf(i), trashedAt: new Date().toISOString() } });
  const restore = (i: Item) => {
    const { trashedFrom, trashedAt: _t, ...rest } = (i.meta ?? {}) as Record<string, unknown>;
    const to = String(trashedFrom || INBOX), ok = to === ROOT || to === INBOX || (byId.has(to) && byId.get(to)!.board !== TRASH);
    update(i.id, { board: ok ? to : INBOX, meta: rest });
  };
  const removeDeep = (i: Item) => { if (isCapsule(i)) descendants(i.id, all).forEach(id => remove(id)); else remove(i.id); };
  useEffect(() => { for (const i of trash) if (Date.now() - new Date(String(i.meta?.trashedAt ?? i.at)).getTime() > KEEP_DAYS * 864e5) removeDeep(i); }, [trash.length]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Move things into a capsule; they arrive at the top, keeping their order. */
  const moveTo = (ids: string[], to: string) => {
    if (to !== ROOT && to !== INBOX) noteCap(to);
    const top = Math.min(0, ...kids(to).map(sortKey)), list = ordered(ids.map(id => byId.get(id)!).filter(Boolean));
    list.forEach((i, k) => update(i.id, { board: to, meta: { ...(i.meta ?? {}), ord: top - list.length + k } }));
  };
  const makeCapsule = (name: string, ids: string[] = []) => {
    const parent = here === INBOX || here === TRASH ? ROOT : here;
    const first = ids.map(id => byId.get(id)).filter((x): x is Item => !!x && parentOf(x) === parent);
    const ord = first.length ? Math.min(...first.map(sortKey)) - .5 : Math.min(0, ...kids(parent).map(sortKey)) - 1;
    const id = add({ kind: 'future', body: '', title: name, board: parent, meta: { capsule: true, ord } });
    if (ids.length) ids.forEach(x => { const i = byId.get(x); if (i) update(x, { board: id }); });
    navLabels.set(id, name);
    return { id, parent };
  };
  const setSize = (i: Item, s: Size | null) => { const { size: _s, ...m } = (i.meta ?? {}) as Record<string, unknown>; update(i.id, { meta: s ? { ...m, size: s } : m }); };
  const flag = (i: Item) => { const { flag: f, ...m } = (i.meta ?? {}) as Record<string, unknown>; const a = classify(i); update(i.id, { meta: f ? m : { ...m, flag: { at: new Date().toISOString(), kind: a.kind, size: sizeOf(a, { kids }) } } }); };

  const target = here === ROOT || here === TRASH ? INBOX : here, targetName = nameOf(target, byId);
  // iOS only raises the keyboard for focus inside the tap gesture: mount the sheet synchronously, then focus in the same handler
  const openCapture = () => { flushSync(() => setTyping(true)); document.querySelector<HTMLTextAreaElement>('[data-typing-autofocus]')?.focus({ preventScroll: true }); };
  const sheet = typing && (
    <Typing mode="future" photos low autoFocus initialImages={pre} label={`future · ${targetName.toLowerCase()}`} prompt={target === INBOX ? 'An idea, a link, a question. It waits in the inbox.' : `Into ${targetName}: an idea, a link, a question.`} placeholder="What if…"
      onCancel={() => { void dropImages(pre.map(x => x.id)); setPre([]); setTyping(false); }}
      onSave={(t, _tags, imgs) => { add({ kind: 'future', body: t, board: target, meta: imgs.length ? { images: imgs } : undefined }); setPre([]); setTyping(false); }} />
  );
  const open = sheetId ? byId.get(sheetId) : undefined, page = pageId ? byId.get(pageId) : undefined;
  const overlays = <>
    {view && <Viewer shots={view.shots} start={view.start} onClose={() => setView(null)} />}
    {page && (() => {
      // the artifacts beside this one, in the order the capsule shows them
      const sibs = ordered(kids(parentOf(page))).filter(i => !isCapsule(i)), n = sibs.findIndex(i => i.id === page.id);
      const go = (step: 1 | -1) => { const nx = sibs[n + step]; if (nx) { haptic(6); setPageId(nx.id, 'replace'); } };
      const after = () => { const nx = sibs[n + 1] ?? sibs[n - 1]; setPageId(nx && nx.id !== page.id ? nx.id : null, 'replace'); };
      const inInbox = parentOf(page) === INBOX;
      const recent = recentCaps(), caps = mine.filter(isCapsule).map(c => ({ id: c.id, name: c.title || 'Untitled' }))
        .sort((x, y) => { const a = recent.indexOf(x.id), b = recent.indexOf(y.id); return (a < 0 ? 99 : a) - (b < 0 ? 99 : b) || x.name.localeCompare(y.name); });
      return <ArtifactPage item={page} onClose={() => setPageId(null)} onOpenPhoto={k => openPic([page], page, k)} onOpenWeb={(urls, k) => setView({ shots: urls.map(u => ({ ref: { id: 'web:' + u, w: 0, h: 0 }, src: u, text: page.body.replace(URL_RE, '').trim(), day: page.day })), start: k })} onOptions={() => setSheetId(page.id)} toast={toast}
        pos={n >= 0 && sibs.length > 1 ? { n: n + 1, of: sibs.length } : undefined} onGo={go}
        extra={inInbox && <FileRow key={`file-${page.id}`} caps={caps}
          onFile={to => { moveTo([page.id], to); setToast(`Filed into ${nameOf(to, byId)}`); haptic(10); after(); }}
          onNew={name => { const id = add({ kind: 'future', body: '', title: name, board: ROOT, meta: { capsule: true, ord: Math.min(0, ...kids(ROOT).map(sortKey)) - 1 } }); navLabels.set(id, name); update(page.id, { board: id }); noteCap(id); setToast(`Made “${name}”`); haptic(10); after(); }}
          onTrash={() => { toTrash(page); after(); }} />} />;
    })()}
    {open && !editing && !moving && <ArtifactSheet item={open} onClose={() => setSheetId(null)}
      onOpenPhoto={k => openPic([open], open, k)} onEdit={() => setEditing(open)} onMove={() => setMoving([open.id])}
      onTrash={() => { toTrash(open); setSheetId(null); setPageId(null); }} onWhen={v => update(open.id, { meta: { ...(open.meta ?? {}), when: v || undefined } })} onCat={c => update(open.id, { meta: { ...(open.meta ?? {}), cat: c ?? undefined } })} env={{ kids }} onSize={s => setSize(open, s)} onFlag={() => flag(open)} />}
    {moving && <MoveSheet ids={moving} items={mine} onClose={() => setMoving(null)} onPick={to => { moveTo(moving, to); setToast(`Moved to ${nameOf(to, byId)}`); setMoving(null); setSel(null); if (sheetId) setSheetId(null); setPageId(null); }} />}
    {editing && <PinEdit item={editing} onClose={() => setEditing(null)} onSave={(body, imgs) => { const { images: _i, ...meta } = (editing.meta ?? {}) as Record<string, unknown>; update(editing.id, { body, meta: imgs.length ? { ...meta, images: imgs } : meta }); setEditing(null); }} />}
  </>;
  const photoItems = mine.filter(i => imgsOf(i).length);

  const openItem = (id: string) => { const i = byId.get(id); if (!i) return; setCurated(false); if (isCapsule(i)) setBoard(id); else setPageId(id); };
  if (curated) return <Curated focus={typeof curated === 'string' ? curated : undefined} only={Array.isArray(curated) ? curated : undefined} onClose={() => setCurated(false)} onOpenItem={openItem} />;

  if (allPhotos) {
    const shots = shotsOf(photoItems);
    return (
      <div className="screen" style={{ paddingBottom: 12, touchAction: 'pan-y' }}>
        <Decor />
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 6 }}>
          <span className="it" style={{ fontSize: 20 }}>Photos</span>
          <span className="caps">{shots.length} saved</span>
        </div>
        <div ref={keepScroll(`future:${board}:a`)} className="scroll grow" style={{ position: 'relative', margin: '6px -24px 0', padding: '0 24px 16px' }}>
          <Grid shots={shots} onOpen={k => setView({ shots, start: k })} />
        </div>
        <Capture label="Save an idea, link or question…" onTap={openCapture} onPhotos={takePhotos} />
        {sheet}{overlays}
      </div>
    );
  }

  if (here === TRASH) {
    return (
      <div className="screen" style={{ paddingBottom: 12, touchAction: 'pan-y' }}>
        <Decor />
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 6 }}>
          <span className="it" style={{ fontSize: 20 }}>Trash</span>
          <span className="caps">{trash.length}</span>
        </div>
        <div className="it" style={{ position: 'relative', fontSize: 12.5, color: INK2, paddingBottom: 6 }}>Deleted artifacts wait here for {KEEP_DAYS} days.</div>
        <div ref={keepScroll(`future:${board}:b`)} className="scroll grow" style={{ position: 'relative', margin: '-6px -24px 0', padding: '18px 24px 16px', display: 'flex', flexDirection: 'column', gap: 12, WebkitMaskImage: FADE, maskImage: FADE }}>
          {trash.length === 0 && <div className="it mute" style={{ textAlign: 'center', marginTop: 60, fontSize: 15 }}>Nothing thrown away.<Drg n="tiny" w={90} style={{ margin: '16px auto 0' }} /></div>}
          {trash.map(i => (
            <div key={i.id} className="pinned" style={{ flex: 'none', opacity: .92 }}>
              {isCapsule(i)
                ? <div><span className="serif" style={{ fontSize: 18 }}>{i.title || 'Untitled'}</span><div style={{ fontSize: 11.5, color: INK2, marginTop: 2 }}>capsule · {descendants(i.id, all).size - 1} inside</div></div>
                : <><Pics item={i} onOpen={n => openPic(trash, i, n)} />
                  {i.body && <div style={{ fontSize: 13.5, lineHeight: 1.4, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{gistOf(i)}</div>}</>}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10 }}>
                <span style={{ fontSize: 10.5, color: INK2, flex: 1 }}>from {nameOf(String(i.meta?.trashedFrom ?? INBOX), byId)} · {ago(String(i.meta?.trashedAt ?? i.at).slice(0, 10))}</span>
                <button className="chip" style={{ height: 30, fontSize: 12 }} onClick={() => restore(i)}>Restore</button>
                <button className="chip" style={{ height: 30, fontSize: 12, color: sure === i.id ? '#fff' : CRIMSON, background: sure === i.id ? CRIMSON : undefined }} onClick={() => (sure === i.id ? (removeDeep(i), setSure(null)) : setSure(i.id))}>{sure === i.id ? 'Delete forever' : 'Delete'}</button>
              </div>
            </div>
          ))}
        </div>
        {trash.length > 1 && <button className="chip press" style={{ position: 'relative', height: 44, color: sure === 'all' ? '#fff' : CRIMSON, background: sure === 'all' ? CRIMSON : '#fff' }} onClick={() => (sure === 'all' ? (trash.forEach(removeDeep), setSure(null)) : setSure('all'))}>{sure === 'all' ? `Tap again to delete ${trash.length} for good` : 'Empty trash'}</button>}
        {overlays}
      </div>
    );
  }

  /* ---------- the front page: Inbox, then four doors; a door opens its category ---------- */
  const titleOf = (i: Item) => (i.title || gistOf(i)).split('\n')[0];
  const inCat = (k: Cat) => mine.filter(i => catOf(i) === k);
  const unsorted = kids(ROOT).filter(i => isCapsule(i) && !catOf(i));
  const todayS = todayStr();
  if (here === ROOT && !catView) {
    const inboxN = kids(INBOX).length;
    const lead = (k: Cat) => { const l = inCat(k); if (k === 'plan') { const up = l.filter(i => typeof i.meta?.when === 'string' && String(i.meta.when) >= todayS).sort((a, b) => String(a.meta!.when).localeCompare(String(b.meta!.when)))[0]; if (up) return { t: titleOf(up), s: `next ${fromDstr(String(up.meta!.when)).toLocaleDateString('en', { month: 'short', day: 'numeric' })}` }; } const x = [...l].sort((a, b) => b.at.localeCompare(a.at))[0]; return x ? { t: titleOf(x), s: '' } : null; };
    return (
      <div className="screen" style={{ paddingBottom: 12, touchAction: 'pan-y' }}>
        <Decor />
        <div ref={keepScroll('future:doors')} className="scroll grow" style={{ position: 'relative', margin: '0 -24px -12px', padding: '10px 24px 104px' }}>
          {cur.has && (
            <button className="press" onClick={() => setCurated(true)} aria-label={`Curated, ${cur.n} waiting`} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', height: 48, marginBottom: 12, padding: '0 16px', borderRadius: 14, background: cur.n ? 'rgba(255,251,241,.9)' : 'rgba(255,255,255,.55)', boxShadow: cur.n ? '0 0 0 1px rgba(176,138,100,.45)' : '0 0 0 1px rgba(43,50,71,.10)' }}>
              <span className="it" style={{ fontSize: 15, flex: 1, textAlign: 'left' }}>Curated</span>
              <span className="caps">{cur.n ? `${cur.n} waiting` : 'all seen'}</span>
            </button>
          )}
          <button className="press" onClick={() => setBoard(INBOX)} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', height: 64, marginBottom: 12, padding: '0 16px', borderRadius: 16, background: INK, color: '#fff', textAlign: 'left' }}>
            <span className="serif" style={{ fontSize: 18, flex: 1 }}>Inbox</span>
            <span style={{ fontSize: 12, opacity: .75 }}>{inboxN ? `${inboxN} to sort` : 'all sorted'}</span>
            <span style={{ fontSize: 18, opacity: .7 }}>›</span>
          </button>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {CATS.map(c => { const n = inCat(c.k).length + cur.kept.filter(p => p.category === c.k).length, l = lead(c.k);
              return (
                <button key={c.k} className="press" onClick={() => { haptic(6); setCatView(c.k); }} aria-label={`${c.label}, ${n}`} style={{ height: 126, borderRadius: 18, padding: 14, background: c.hue, textAlign: 'left', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 0 0 1px rgba(43,50,71,.06)' }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span className="serif" style={{ fontSize: 20 }}>{c.label}</span><span style={{ fontSize: 13, color: INK2 }}>{n || ''}</span></span>
                  <span>{l ? <><span className="it" style={{ fontSize: 14, lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{l.t}</span>{l.s && <span style={{ fontSize: 11.5, color: INK2 }}>{l.s}</span>}</> : <span style={{ fontSize: 12, color: INK2 }}>nothing here yet</span>}</span>
                </button>); })}
          </div>
          {unsorted.length > 0 && <button className="press" onClick={() => setCatView('unsorted')} style={{ display: 'flex', alignItems: 'center', width: '100%', marginTop: 14, padding: '10px 4px', fontSize: 13.5, color: INK2 }}><span className="it" style={{ flex: 1, textAlign: 'left' }}>{unsorted.length} capsule{unsorted.length > 1 ? 's' : ''} without a category</span><span>›</span></button>}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 22, marginTop: unsorted.length ? 2 : 16 }}>
            {photoItems.length > 0 && <button className="press" onClick={() => setAllPhotos(true)} style={{ fontSize: 12.5, color: INK2 }}>Photos · {photoItems.reduce((n, i) => n + imgsOf(i).length, 0)}</button>}
            {trash.length > 0 && <button className="press" onClick={() => setBoard(TRASH)} style={{ fontSize: 12.5, color: INK2 }}>Trash · {trash.length}</button>}
          </div>
        </div>
        <div style={{ position: 'absolute', left: 24, right: 24, bottom: 12, zIndex: 2 }}>
          {toast && <div role="status" className="it" style={{ textAlign: 'center', fontSize: 13, color: INK2, marginBottom: 8 }}>{toast}</div>}
          <Capture label="Save an idea, link or question…" onTap={openCapture} onPhotos={takePhotos} />
        </div>
        {sheet}{overlays}
      </div>
    );
  }
  if (here === ROOT && catView) {
    const unsortedView = catView === 'unsorted';
    const def = CATS.find(c => c.k === catView);
    let rows = unsortedView ? unsorted : inCat(catView as Cat);
    const pages = cur.kept.filter(p => p.category === catView);
    const boards: string[] = Array.from(new Set<string>(rows.map(i => parentOf(i)).filter(b => b !== ROOT && b !== INBOX)));
    if (boardF) rows = rows.filter(i => parentOf(i) === boardF);
    rows = catView === 'plan' ? [...rows].sort((a, b) => (String(a.meta?.when ?? '9999')).localeCompare(String(b.meta?.when ?? '9999'))) : [...rows].sort((a, b) => b.at.localeCompare(a.at));
    return (
      <div className="screen" style={{ paddingBottom: 12, touchAction: 'pan-y' }}>
        <Decor />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'baseline', gap: 10, paddingBottom: 6, paddingTop: 8 }}>
          <button className="serif press" onClick={() => setCatView(null)} style={{ fontSize: 26, lineHeight: 1.15, textAlign: 'left', flex: 1 }}>{unsortedView ? 'No category' : def!.label}</button>
          <span className="caps">{rows.length + pages.length}</span>
        </div>
        {boards.length > 1 && <div className="scroll" style={{ position: 'relative', display: 'flex', gap: 6, overflowX: 'auto', margin: '0 -24px', padding: '2px 24px 8px' }}>
          <button className={`chip press ${boardF ? '' : 'on'}`} style={{ height: 32, flex: 'none' }} onClick={() => setBoardF(null)}>All</button>
          {boards.map(b => <button key={b} className={`chip press ${boardF === b ? 'on' : ''}`} style={{ height: 32, flex: 'none' }} onClick={() => setBoardF(boardF === b ? null : b)}>{nameOf(b, byId)}</button>)}
        </div>}
        <div ref={keepScroll(`future:cat:${catView}`)} className="scroll grow" style={{ position: 'relative', margin: '0 -24px -12px', padding: '6px 24px 104px', WebkitMaskImage: FADE, maskImage: FADE }}>
          {rows.length + pages.length === 0 && <div className="it mute" style={{ textAlign: 'center', marginTop: 48, fontSize: 15 }}>{unsortedView ? 'Everything has a category.' : 'Nothing here yet. Open an artifact or capsule and choose a category.'}</div>}
          {!boardF && pages.map(p => (
            <button key={p.id} className="press" onClick={() => { haptic(6); setCurated(p.id); }} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', padding: '13px 14px', marginBottom: 8, borderRadius: 14, background: 'rgba(255,251,241,.9)', boxShadow: '0 0 0 1px rgba(176,138,100,.45)' }}>
              <span className="serif" style={{ flex: 1, minWidth: 0, fontSize: 17, lineHeight: 1.25 }}>{p.title}</span><span style={{ color: INK2 }}>›</span>
            </button>))}
          {rows.map(i => { const w = typeof i.meta?.when === 'string' ? String(i.meta.when) : '', cids = pagesIn(i.id), par = parentOf(i);
            return (
              <div key={i.id} style={{ display: 'flex', alignItems: 'stretch', gap: 8, marginBottom: 8 }}>
                <button className="press" onClick={() => { haptic(6); if (isCapsule(i)) setBoard(i.id); else setPageId(i.id); }} style={{ flex: 1, minWidth: 0, textAlign: 'left', padding: '13px 14px', borderRadius: 14, background: 'rgba(255,255,255,.78)', boxShadow: '0 0 0 1px rgba(43,50,71,.07)', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span className="serif" style={{ fontSize: 17, lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{titleOf(i)}</span>
                  <span style={{ fontSize: 11.5, color: INK2 }}>{w ? <b style={{ color: CRIMSON, fontWeight: 600 }}>{fromDstr(w).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</b> : null}{w ? ' · ' : ''}{par !== ROOT && par !== INBOX ? `${nameOf(par, byId)} · ` : ''}{isCapsule(i) ? 'capsule' : ago(i.day)}</span>
                </button>
                {unsortedView
                  ? <CatChip v={null} set={c => update(i.id, { meta: { ...(i.meta ?? {}), cat: c ?? undefined } })} />
                  : cids.length ? <button className="chip press" onClick={() => { haptic(6); openPages(cids); }} style={{ height: 'auto', alignSelf: 'stretch', padding: '0 12px', flex: 'none' }}>Curated</button> : null}
              </div>); })}
        </div>
        <div style={{ position: 'absolute', left: 24, right: 24, bottom: 12, zIndex: 2 }}>
          {toast && <div role="status" className="it" style={{ textAlign: 'center', fontSize: 13, color: INK2, marginBottom: 8 }}>{toast}</div>}
          <Capture label="Save an idea, link or question…" onTap={openCapture} onPhotos={takePhotos} />
        </div>
        {sheet}{overlays}
      </div>
    );
  }

  /* ---------- a capsule (the root, the inbox, or one you made) ---------- */
  const list = ordered(kids(here));
  const crumbs = pathTo(here, byId).slice(0, -1), deep = crumbs.length > 1;
  const inbox = kids(INBOX);
  const stale = mine.filter(i => !isCapsule(i) && Date.now() - new Date(i.at).getTime() > 14 * 864e5);
  const resurface = here !== ROOT || seen === todayStr() || !stale.length ? null : stale[new Date().getDate() % stale.length];
  const markSeen = () => { localStorage.setItem(HK, todayStr()); setSeen(todayStr()); };
  const tap = (id: string) => {
    if (sel) { setSel(v => { const n = new Set(v); if (n.has(id)) n.delete(id); else n.add(id); return n; }); return; }
    const i = byId.get(id); if (!i) return;
    if (isCapsule(i)) setBoard(id); else setPageId(id);
  };
  const reorder = (ids: string[]) => {
    const keys = list.map(sortKey).sort((x, y) => x - y);
    ids.forEach((id, k) => { const i = byId.get(id); const v = keys[k] + k * 1e-6; if (i && sortKey(i) !== v) update(id, { meta: { ...(i.meta ?? {}), ord: v } }); });
  };
  const long = (id: string) => setSel(v => { const n = new Set(v ?? []); n.add(id); return n; });
  const selIds = sel ? [...sel] : [];

  const inboxTile = here === ROOT && (
    <button className="ctile press" data-drop={INBOX} onClick={() => !sel && setBoard(INBOX)} style={{ gridColumn: 'span 4', gridRow: 'span 1', background: INK, color: '#fff', display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px', textAlign: 'left', opacity: sel ? .5 : 1 }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 13h4l1.5 2.5h5L16 13h4" /><path d="M5.5 5.5h13L20 13v5.5H4V13z" /></svg>
      <span style={{ flex: 1, minWidth: 0 }}><span className="serif" style={{ display: 'block', fontSize: 17 }}>Inbox</span><span style={{ fontSize: 11, opacity: .7 }}>{inbox.length ? `${inbox.length} waiting for a home` : 'all sorted'}</span></span>
      <span style={{ display: 'flex', gap: 4 }}>{ordered(inbox, true).filter(i => imgsOf(i).length).slice(0, 3).map(i => <Mini key={i.id} id={imgsOf(i)[0].id} s={40} />)}</span>
      <span style={{ fontSize: 18, opacity: .7 }}>›</span>
    </button>
  );
  const newTile = !sel && here !== INBOX && (naming === 'new'
    ? <form className="ctile" onSubmit={e => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get('n') || '').trim(); if (v) { makeCapsule(v); } setNaming(null); }}
        style={{ gridColumn: 'span 2', gridRow: 'span 1', padding: '0 12px', display: 'flex', alignItems: 'center', background: '#F6EEE0' }}>
        <input name="n" autoFocus placeholder="Name it" aria-label="Capsule name" onBlur={e => { if (!e.currentTarget.value.trim()) setNaming(null); }} style={{ border: 0, background: 'transparent', outline: 'none', fontFamily: 'var(--serif)', fontSize: 16, width: '100%', color: INK }} />
      </form>
    : <button className="press" onClick={() => setNaming('new')} style={{ gridColumn: 'span 2', gridRow: 'span 1', borderRadius: 12, border: '1.2px dashed rgba(43,50,71,.28)', fontSize: 13, color: INK2 }}>+ New capsule</button>);

  return (
    <div className="screen" style={{ paddingBottom: 12, touchAction: 'pan-y' }}>
      <Decor />
      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 10, paddingBottom: 4, paddingTop: here === ROOT ? 8 : 0 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {deep && (
            <div className="caps" style={{ display: 'flex', gap: 5, flexWrap: 'nowrap', overflow: 'hidden', fontSize: 9.5 }}>
              {crumbs.map((c, k) => <span key={c} style={{ display: 'flex', gap: 5, minWidth: 0 }}><button className="press caps" style={{ fontSize: 9.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} onClick={() => setBoard(c === ROOT ? null : c)}>{nameOf(c, byId)}</button>{k < crumbs.length - 1 && <span aria-hidden="true">›</span>}</span>)}
            </div>
          )}
          {here === ROOT
            ? <span className="it" style={{ fontSize: 15, color: INK2 }}>{mine.length ? `${kids(ROOT).filter(isCapsule).length} capsules` : 'Somedays, kept close'}</span>
            : naming === 'rename'
              ? <form onSubmit={e => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get('n') || '').trim(); if (v) update(here, { title: v }); setNaming(null); }}>
                  <input name="n" autoFocus defaultValue={nameOf(here, byId)} aria-label="Capsule name" onBlur={e => { const v = e.currentTarget.value.trim(); if (v && v !== nameOf(here, byId)) update(here, { title: v }); setNaming(null); }}
                    style={{ border: 0, borderBottom: '1px dashed rgba(43,50,71,.3)', background: 'transparent', outline: 'none', fontFamily: 'var(--serif)', fontSize: 26, width: '100%', color: INK, padding: 0 }} />
                </form>
              : <button className="serif press" onClick={() => here !== INBOX && setNaming('rename')} style={{ fontSize: 26, lineHeight: 1.15, textAlign: 'left', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>{nameOf(here, byId)}</button>}
        </div>
        {here === ROOT && photoItems.length > 0 && !sel && <button className="chip press" style={{ height: 32 }} onClick={() => setAllPhotos(true)}>Photos · {photoItems.reduce((n, i) => n + imgsOf(i).length, 0)}</button>}
        {here === INBOX && !sel && list.some(i => !isCapsule(i)) && <button className="chip on press" style={{ height: 32, padding: '0 14px' }} onClick={() => setPageId(list.find(i => !isCapsule(i))!.id)}>Sort</button>}
        {here !== ROOT && here !== INBOX && here !== TRASH && !sel && pagesIn(here).length > 0 && <button className="chip press" style={{ height: 32 }} onClick={() => { haptic(6); openPages(pagesIn(here)); }}>Curated{pagesIn(here).length > 1 ? ` · ${pagesIn(here).length}` : ''}</button>}
        {here !== ROOT && here !== INBOX && here !== TRASH && !sel && byId.get(here) && <CatChip v={catOf(byId.get(here)!)} set={c => { const x = byId.get(here)!; update(here, { meta: { ...(x.meta ?? {}), cat: c ?? undefined } }); }} />}
        {here !== ROOT && here !== INBOX && here !== TRASH && !sel && byId.get(here) && <WhenChip v={String(byId.get(here)!.meta?.when ?? '')} set={v => { const c = byId.get(here)!; update(here, { meta: { ...(c.meta ?? {}), when: v || undefined } }); }} />}
        {list.length > 0 && <button className="press caps" style={{ padding: '6px 0' }} onClick={() => setSel(sel ? null : new Set())}>{sel ? 'done' : 'select'}</button>}
      </div>

      <div ref={keepScroll(`future:${board}:c`)} className="scroll grow" style={{ position: 'relative', margin: '0 -24px -12px', padding: '14px 24px 104px', WebkitMaskImage: FADE, maskImage: FADE }}>
        {here === ROOT && !sel && cur.has && (
          <button className="press" onClick={() => setCurated(true)} aria-label={`Curated, ${cur.n} waiting`} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', height: 48, marginBottom: 12, padding: '0 16px', borderRadius: 14, background: cur.n ? 'rgba(255,251,241,.9)' : 'rgba(255,255,255,.55)', boxShadow: cur.n ? '0 0 0 1px rgba(176,138,100,.45)' : '0 0 0 1px rgba(43,50,71,.10)' }}>
            <span className="it" style={{ fontSize: 15, flex: 1, textAlign: 'left' }}>Curated</span>
            <span className="caps">{cur.n ? `${cur.n} waiting` : 'all seen'}</span>
          </button>
        )}
        {here === ROOT && !sel && <Upcoming items={mine} onOpen={i => (isCapsule(i) ? setBoard(i.id) : setPageId(i.id))} />}
        <CapsuleGrid list={list} env={{ kids }} sel={sel} onTap={tap} onLong={long} onReorder={reorder} onResize={(id, sz) => { const i = byId.get(id); if (i) setSize(i, sz); }} onDrop={(id, to) => { moveTo([id], to); setToast(`Moved into ${nameOf(to, byId)}`); }} lead={inboxTile} tail={newTile} />
        {list.length === 0 && here !== ROOT && <div className="it mute" style={{ textAlign: 'center', marginTop: 40, fontSize: 15 }}>{here === INBOX ? 'The inbox is clear.' : 'An empty capsule. Add the first artifact below, or drag one in.'}<div style={{ margin: '18px auto 0', width: 120 }}><DrgFit n="future" w={120} h={91} /></div></div>}
        {here === ROOT && trash.length > 0 && <button className="press" onClick={() => setBoard(TRASH)} style={{ display: 'block', margin: '18px auto 0', fontSize: 12.5, color: INK2 }}>Trash · {trash.length}</button>}
        {here !== ROOT && here !== INBOX && !sel && <button className="press" onClick={() => { if (sure !== 'cap') { setSure('cap'); return; } const c = byId.get(here); if (c) { toTrash(c); setBoard(null); } }} style={{ display: 'block', margin: '28px auto 0', fontSize: 12, color: sure === 'cap' ? CRIMSON : INK2 }}>{sure === 'cap' ? `Tap again: move “${nameOf(here, byId)}” and everything in it to the trash` : 'Delete this capsule'}</button>}

        {resurface && (
          <div style={{ position: 'relative', marginTop: 56, animation: 'enter .5s .15s both' }}>
            <Drg n="peek" w={84} style={{ position: 'absolute', right: 0, top: -44 }} />
            <div className="caps">still excited about this?</div>
            {imgsOf(resurface).length > 0 && <div style={{ marginTop: 10 }}><Mini id={imgsOf(resurface)[0].id} s={72} /></div>}
            <div className="it" style={{ fontSize: 23, lineHeight: 1.3, marginTop: 10, maxWidth: 262, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{gistOf(resurface)}</div>
            <div style={{ fontSize: 11.5, color: INK2, marginTop: 8 }}>{nameOf(parentOf(resurface), byId)} · saved {ago(resurface.day)}</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <button className="chip on" style={{ height: 38, padding: '0 18px', gap: 8 }} onClick={() => { update(resurface.id, { meta: { ...(resurface.meta ?? {}), kept: todayStr() } }); markSeen(); }}><Sym n="seal" on s={18} /> Yes, keep it</button>
              <button className="chip" style={{ height: 38, padding: '0 18px', ...(sure === 'rs' ? { background: CRIMSON, color: '#fff' } : {}) }} onClick={() => { if (sure !== 'rs') { setSure('rs'); return; } toTrash(resurface); markSeen(); }}>{sure === 'rs' ? 'Tap again to let go' : 'Let it go'}</button>
            </div>
          </div>
        )}
        {here === ROOT && mine.length === 0 && (
          <div style={{ position: 'relative', marginTop: 24 }}>
            <div className="caps">to begin</div>
            <div className="it" style={{ fontSize: 21, lineHeight: 1.35, marginTop: 10, maxWidth: 300, color: INK }}>Save anything that pulls at you: a place, a question, a someday.</div>
            <div style={{ margin: '22px 0 0 auto', width: 120 }}><DrgFit n="future" w={120} h={91} o={.9} /></div>
          </div>
        )}
      </div>

      <div style={{ position: 'absolute', left: 24, right: 24, bottom: 12, zIndex: 2 }}>
        {toast && <div role="status" className="it" style={{ textAlign: 'center', fontSize: 13, color: INK2, marginBottom: 8 }}>{toast}</div>}
        {sel ? (
          naming === 'from-sel'
            ? <form className="selbar" onSubmit={e => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get('n') || '').trim(); if (!v) return; const { id, parent } = makeCapsule(v, selIds); setSel(null); setNaming(null); if (parent === here) setToast(`Made “${v}”`); else { setToast(`Made “${v}” in Future`); } void id; }}>
                <input name="n" autoFocus placeholder="Name the new capsule" aria-label="New capsule name" style={{ flex: 1, minWidth: 0, border: 0, background: 'transparent', outline: 'none', color: '#fff', fontFamily: 'var(--serif)', fontSize: 16 }} />
                <button className="press" type="submit" style={{ fontWeight: 600 }}>Create</button>
                <button className="press" type="button" aria-label="Cancel" onClick={() => setNaming(null)} style={{ opacity: .7 }}>✕</button>
              </form>
            : <div className="selbar">
                <span style={{ flex: 1, opacity: .8 }}>{selIds.length ? `${selIds.length} selected` : 'Tap to select'}</span>
                <button className="press" disabled={!selIds.length} onClick={() => { setToast('Copying…'); copyArtifacts(selIds.map(id => byId.get(id)).filter((x): x is Item => !!x)).then(m => { setToast(m); if (/^Copied|^Shared/.test(m)) setSel(null); }, () => setToast('Couldn’t copy')); }}>Copy</button>
                <button className="press" disabled={!selIds.length} onClick={() => setMoving(selIds)}>Move</button>
                <button className="press" disabled={!selIds.length} onClick={() => setNaming('from-sel')}>New capsule</button>
                <button className="press" disabled={!selIds.length} style={{ color: sure === 'sel' ? '#FFB4A8' : undefined }} onClick={() => { if (sure !== 'sel') { setSure('sel'); return; } selIds.forEach(id => { const i = byId.get(id); if (i) toTrash(i); }); setSel(null); setSure(null); }}>{sure === 'sel' ? 'Sure?' : 'Delete'}</button>
              </div>
        ) : <Capture label={target === INBOX ? 'Save an idea, link or question…' : `Add to ${targetName}…`} onTap={openCapture} onPhotos={takePhotos} />}
      </div>
      {sheet}{overlays}
    </div>
  );
};

/** A capsule or artifact's category; a native picker under the label, like the date. */
export const CatChip = ({ v, set }: { v: Cat | null; set: (c: Cat | null) => void }) => (
  <label className={`chip press ${v ? 'on' : ''}`} style={{ height: 32, position: 'relative', overflow: 'hidden', flex: 'none' }}>
    {v ? CATS.find(c => c.k === v)!.label : 'category'}
    <select value={v ?? ''} onChange={e => set((e.target.value || null) as Cat | null)} aria-label="Category" style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%' }}>
      <option value="">None</option>
      {CATS.map(c => <option key={c.k} value={c.k}>{c.label}</option>)}
    </select>
  </label>
);

/** A plan's day: dated capsules and artifacts show up ahead of now on Home's trail. */
export const WhenChip = ({ v, set }: { v: string; set: (v: string) => void }) => (
  <label className={`chip press ${v ? 'on' : ''}`} style={{ height: 32, position: 'relative', overflow: 'hidden', ...(v ? { background: CRIMSON } : {}) }}>
    {v ? fromDstr(v).toLocaleDateString('en', { month: 'short', day: 'numeric', year: fromDstr(v).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }) : 'date'}
    <input type="date" value={v} onChange={e => set(e.target.value)} aria-label="Date" style={{ position: 'absolute', inset: 0, opacity: 0 }} />
  </label>
);

/** What's coming, soonest first: dated capsules and artifacts as a row of pennants with how far off they are. */
const Upcoming = ({ items, onOpen }: { items: Item[]; onOpen: (i: Item) => void }) => {
  const today = todayStr();
  const list = items.filter(i => typeof i.meta?.when === 'string' && String(i.meta.when) >= today).sort((a, b) => String(a.meta!.when).localeCompare(String(b.meta!.when)));
  if (!list.length) return null;
  const until = (d: string) => { const n = Math.round((fromDstr(d).getTime() - fromDstr(today).getTime()) / 864e5); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 60 ? `in ${n} days` : `in ${Math.round(n / 30.4)} months`; };
  return (
    <div style={{ margin: '-4px -24px 14px', padding: '0 24px', display: 'flex', gap: 10, overflowX: 'auto', scrollSnapType: 'x mandatory' }} className="scroll">
      {list.map(i => { const d = String(i.meta!.when), cap = isCapsule(i);
        return (
          <button key={i.id} className="press" onClick={() => { haptic(8); onOpen(i); }} style={{ flex: 'none', scrollSnapAlign: 'start', width: 150, minHeight: 92, padding: '12px 14px', borderRadius: 16, textAlign: 'left', background: 'rgba(255,255,255,.78)', boxShadow: '0 0 0 1px rgba(168,50,62,.18), 0 8px 20px rgba(43,50,71,.07)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: CRIMSON, fontSize: 13, fontWeight: 600 }}>
              <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M2 1 V13" stroke={CRIMSON} strokeWidth="1.4" /><path d="M2.5 1.5 L11 4 L2.5 6.5 Z" fill={CRIMSON} /></svg>
              {fromDstr(d).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
            </span>
            <span className="serif" style={{ fontSize: 16, lineHeight: 1.2, color: INK, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{(i.title || i.body || (cap ? 'Capsule' : 'Plan')).split('\n')[0]}</span>
            <span style={{ fontSize: 11.5, color: INK2, marginTop: 'auto' }}>{until(d)}{cap ? ' · capsule' : ''}</span>
          </button>); })}
    </div>
  );
};
