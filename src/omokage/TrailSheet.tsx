// The half sheet that opens from the trail: read what a stretch was (your own lines), and reshape it by hand —
// rename, re-date, set weight and tone, add a chapter, remove. Removing archives (voided_at); nothing is hard-deleted.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../store';
import { isStim } from './special';
import { srcOf, useItems } from './items';
import { haptic } from './haptics';
import { newId, useThreads, type TRow } from './threads';
import { dn, ds, fmtD, type Model } from './trailModel';
import { EMBER, INK, INK2, SKY, todayStr } from './skins';

export type Pick = { kind: 'row' | 'item'; id: string; day?: string };
const TONES: [number, string][] = [[-1, 'draining'], [0, 'mixed'], [1, 'fueling']];
const tcol = (t: number) => (t < -.3 ? EMBER : t > .3 ? SKY : '#9CA0AE');
/** Each level has its own mark, colour and title style, the same ones the trail uses for its labels. */
export const LEVEL: Record<TRow['kind'], { n: string; c: string; bg: string; title: React.CSSProperties }> = {
  arc: { n: 'Arc', c: '#2B3247', bg: 'rgba(43,50,71,.08)', title: { fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 27 } },
  chapter: { n: 'Chapter', c: '#9A7650', bg: 'rgba(176,138,100,.14)', title: { fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 25 } },
  thread: { n: 'Thread', c: '#5F7FA6', bg: 'rgba(111,143,181,.14)', title: { fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 500, fontSize: 20 } },
  spike: { n: 'Moment', c: '#B0603F', bg: 'rgba(208,122,85,.13)', title: { fontFamily: 'var(--serif)', fontSize: 24 } },
  dest: { n: 'Ahead', c: '#A8323E', bg: 'rgba(168,50,62,.10)', title: { fontFamily: 'var(--serif)', fontSize: 25 } },
};
export const LevelMark = ({ k, s = 18 }: { k: TRow['kind']; s?: number }) => {
  const c = LEVEL[k].c;
  return <svg width={s} height={s} viewBox="0 0 20 20" aria-hidden="true" style={{ flex: 'none' }}>
    {k === 'arc' && <path d="M1 12 C6 4, 14 4, 19 9 L19 12 C14 8, 6 8, 1 16 Z" fill={c} opacity=".85" />}
    {k === 'chapter' && <><path d="M4 11 C8 7, 12 7, 16 9" stroke={c} strokeWidth="4" strokeLinecap="round" fill="none" opacity=".8" /><path d="M3 5 V15 M17 5 V15" stroke={c} strokeWidth="1.3" /></>}
    {k === 'thread' && <path d="M1 12 C5 7, 8 15, 12 10 S17 7, 19 9" stroke={c} strokeWidth="1.6" fill="none" />}
    {k === 'spike' && <><ellipse cx="7" cy="8" rx="5" ry="3.6" fill={c} transform="rotate(-25 7 8)" /><ellipse cx="13" cy="8" rx="5" ry="3.6" fill={c} transform="rotate(25 13 8)" /><ellipse cx="8" cy="13.5" rx="3" ry="2.2" fill={c} opacity=".6" /><ellipse cx="12" cy="13.5" rx="3" ry="2.2" fill={c} opacity=".6" /></>}
    {k === 'dest' && <><path d="M5 2 V19" stroke={c} strokeWidth="1.5" /><path d="M5 3 L17 6.5 L5 10 Z" fill={c} /></>}
  </svg>;
};
export const LevelBadge = ({ k }: { k: TRow['kind'] }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 26, padding: '0 10px 0 7px', borderRadius: 99, background: LEVEL[k].bg, color: LEVEL[k].c, fontSize: 12, fontWeight: 600, letterSpacing: '.02em' }}><LevelMark k={k} s={16} />{LEVEL[k].n}</span>
);

export const TrailSheet = ({ pick, model, onClose, onPick, onFly, onDay }: { pick: Pick; model: Model; onClose: () => void; onPick: (p: Pick) => void; onFly: (a: number, b: number) => void; onDay: (d: string) => void }) => {
  const { live, put, patch } = useThreads();
  const { items, update } = useItems();
  const { state } = useApp();
  const [sure, setSure] = useState(false);
  useEffect(() => { setSure(false); }, [pick.id]);
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); }, [sure]);

  // on the shell itself, above the tab bar and the header
  const wrap = (body: React.ReactNode) => createPortal(
    <>
      <div onPointerDown={onClose} style={{ position: 'fixed', inset: 0, zIndex: 19 }} />
      <div className="scroll" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, maxWidth: 520, margin: '0 auto', zIndex: 20, maxHeight: '72vh', overflowY: 'auto', background: '#fff', borderRadius: '20px 20px 0 0', boxShadow: '0 -10px 40px rgba(43,50,71,.16)', padding: '10px 22px calc(var(--bot) + 18px)', animation: 'enter .3s var(--ease)' }}>
        <div style={{ width: 38, height: 4, borderRadius: 2, background: 'rgba(43,50,71,.18)', margin: '0 auto 12px' }} />
        {body}
      </div>
    </>,
    document.querySelector('.omk') ?? document.body);

  if (pick.kind === 'item') {
    const it = items.find(i => i.id === pick.id); if (!it) return null;
    const when = String(it.meta?.when ?? '');
    return wrap(<>
      <div style={{ fontSize: 12.5, color: INK2 }}>Future · ahead</div>
      <div className="serif" style={{ fontSize: 26, lineHeight: 1.1, margin: '4px 0 10px' }}>{(it.title || it.body).split('\n')[0]}</div>
      <Row k="When"><input type="date" value={when} onChange={e => update(it.id, { meta: { ...(it.meta ?? {}), when: e.target.value || undefined } })} style={inp} /></Row>
      {it.body && it.title && <p className="it" style={{ fontSize: 16, lineHeight: 1.45, color: INK }}>{it.body}</p>}
    </>);
  }

  const r = live.find(x => x.id === pick.id); if (!r) return null;
  const parent = r.parent ? live.find(x => x.id === r.parent) : undefined;
  const arc = r.kind === 'arc' ? r : parent?.kind === 'arc' ? parent : parent ? live.find(x => x.id === parent.parent) : undefined;
  const kids = r.kind === 'arc' ? live.filter(x => x.parent === r.id && x.kind === 'chapter' && x.a).sort((a, b) => a.a!.localeCompare(b.a!)) : [];
  const threads = live.filter(x => x.kind === 'thread' && x.parent === r.id);
  const setW = (w: number) => { haptic(6); patch(r.id, { w }); };
  const remove = () => { if (!sure) { setSure(true); return; } haptic(14); patch(r.id, { voided_at: new Date().toISOString() }); onClose(); };
  const addChapter = () => {
    haptic(10); const id = newId('ch');
    put({ id, kind: 'chapter', parent: r.id, name: 'New chapter', a: todayStr(), b: null, w: 1, tone: 0, readings: [], quotes: [], rem: false, ord: 0 });
    onPick({ kind: 'row', id });
  };
  const ctx = useMemo(() => {
    if (r.kind === 'spike') return r.a ? [{ d: r.a, bits: dayBits(r.a, state.days, items, arc?.id) }].filter(x => x.bits.length) : [];
    if (r.kind !== 'chapter' && r.kind !== 'thread' || !r.a) return [];
    const end = r.b ?? todayStr(), ds0: string[] = [];
    for (const d of Object.keys(state.days)) if (d >= r.a && d <= end) ds0.push(d);
    for (const i of items) if (i.kind === 'dump' && i.day >= r.a && i.day <= end) ds0.push(i.day);
    return [...new Set(ds0)].sort().reverse().map(d => ({ d, bits: dayBits(d, state.days, items, arc?.id) })).filter(x => x.bits.length).slice(0, 6);
  }, [r, arc?.id, state.days, items]);
  const span = r.a ? (r.kind === 'spike' || r.kind === 'dest' ? fmtD(dn(r.a), true) : `${fmtD(dn(r.a))} – ${r.b ? fmtD(dn(r.b), true) : 'now'}`) : '';

  return wrap(<>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <LevelBadge k={r.kind} />
      {arc && arc.id !== r.id && <button className="press" onClick={() => onPick({ kind: 'row', id: arc.id })} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: INK2, minHeight: 30 }}>in <LevelMark k="arc" s={14} />{arc.name}</button>}
      {r.rem && <span style={{ fontSize: 12, color: INK2 }}>remembered later</span>}
      {(r.quiet || (r.quotes ?? []).length > 0 || ctx.length > 0) && (
        <button className="press" onClick={() => { haptic(6); patch(r.id, { quiet: !r.quiet }); }} aria-label={r.quiet ? 'Show your words' : 'Hide your words'} aria-pressed={!!r.quiet}
          style={{ width: 44, height: 44, margin: '-9px -12px -9px auto', display: 'grid', placeItems: 'center', color: INK2, opacity: r.quiet ? .8 : .4 }}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
            {r.quiet ? <path d="M2 8.5 C5 13, 15 13, 18 8.5 M5 11.5 L3.6 13.6 M10 12.2 V14.8 M15 11.5 L16.4 13.6" /> : <><path d="M2 10 C5 5, 15 5, 18 10 C15 15, 5 15, 2 10 Z" /><circle cx="10" cy="10" r="2.4" /></>}
          </svg>
        </button>)}
    </div>
    <input key={r.id} defaultValue={r.name} onBlur={e => { const v = e.target.value.trim(); if (v && v !== r.name) patch(r.id, { name: v }); }} aria-label="Name"
      style={{ ...inp, ...LEVEL[r.kind].title, width: '100%', lineHeight: 1.15, height: 'auto', margin: '8px 0 4px', padding: 0, border: 0, color: INK }} />
    {span && <div style={{ fontSize: 13, color: INK2 }}>{span}</div>}

    {r.kind !== 'arc' && r.kind !== 'dest' && (
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '14px 0 4px', flexWrap: 'wrap' }}>
        <span style={{ display: 'flex', gap: 2 }}>{[1, 2, 3].map(k => (
          <button key={k} className="press" onClick={() => setW(k)} aria-label={`Weight ${k}`} style={{ width: 32, height: 36, display: 'grid', placeItems: 'center' }}>
            <i style={{ width: 9 + k * 2, height: 9 + k * 2, borderRadius: '50%', background: tcol(r.tone), opacity: k <= Math.round(r.w) ? .9 : .18 }} />
          </button>))}</span>
        <span style={{ display: 'flex', gap: 4 }}>{TONES.map(([t, n]) => (
          <button key={n} className={`chip press ${Math.round(r.tone) === t ? 'on' : ''}`} onClick={() => { haptic(6); patch(r.id, { tone: t }); }} style={{ height: 34, ...(Math.round(r.tone) === t ? { background: tcol(t), color: '#fff' } : {}) }}>{n}</button>))}</span>
      </div>
    )}

    {r.kind !== 'arc' && (
      <div style={{ display: 'flex', gap: 10, margin: '10px 0 2px' }}>
        <Row k={r.kind === 'spike' || r.kind === 'dest' ? 'Day' : 'From'}><input type="date" value={r.a ?? ''} onChange={e => e.target.value && patch(r.id, { a: e.target.value })} style={inp} /></Row>
        {(r.kind === 'chapter' || r.kind === 'thread') && <Row k="Until"><input type="date" value={r.b ?? ''} onChange={e => patch(r.id, { b: e.target.value || null })} style={inp} /></Row>}
      </div>
    )}

    {!r.quiet && (r.quotes ?? []).map((q, k) => (
      <blockquote key={k} className="it" style={{ margin: '14px 0 0', fontSize: 17, lineHeight: 1.45, color: INK }}>“{q.t}”<span style={{ display: 'block', fontStyle: 'normal', fontSize: 12, color: INK2, marginTop: 3 }}>{fmtD(dn(q.d), true)}</span></blockquote>
    ))}

    {!r.quiet && ctx.length > 0 && (
      <div style={{ marginTop: 18 }}>
        <div className="caps" style={{ marginBottom: 4 }}>{r.kind === 'spike' ? 'what you wrote that day' : 'from this stretch'}</div>
        {ctx.map(({ d, bits }) => (
          <button key={d} className="press" onClick={() => onDay(d)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 0', borderTop: '1px solid rgba(43,50,71,.07)' }}>
            <span style={{ fontSize: 12, color: INK2 }}>{fmtD(dn(d), true)} ›</span>
            {bits.slice(0, r.kind === 'spike' ? 6 : 2).map((b, k) => (
              <span key={k} style={{ display: 'block', marginTop: 4 }}>
                <span style={{ fontSize: 11.5, color: INK2 }}>{b.k}</span>
                <span className="it" style={{ display: '-webkit-box', WebkitLineClamp: r.kind === 'spike' ? 6 : 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: 15, lineHeight: 1.4, color: INK }}>{b.t}</span>
              </span>))}
          </button>))}
      </div>
    )}

    {r.kind === 'arc' && (
      <div style={{ marginTop: 10 }}>
        {kids.map(c => (
          <button key={c.id} className="press" onClick={() => { const a = dn(c.a!), b = c.b ? dn(c.b) : model.now; onFly(a, b); }} style={{ display: 'flex', width: '100%', justifyContent: 'space-between', gap: 12, padding: '11px 0', borderTop: '1px solid rgba(43,50,71,.08)', textAlign: 'left' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><LevelMark k="chapter" /><span className="it" style={{ fontSize: 16 }}>{c.name}</span></span><span style={{ fontSize: 12, color: INK2, whiteSpace: 'nowrap' }}>{fmtD(dn(c.a!))} – {c.b ? fmtD(dn(c.b)) : 'now'}</span>
          </button>))}
        <button className="press" onClick={addChapter} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 0', borderTop: '1px solid rgba(43,50,71,.08)', width: '100%', textAlign: 'left', fontSize: 14, color: LEVEL.chapter.c }}><LevelMark k="chapter" />+ chapter starting today</button>
      </div>
    )}
    {threads.length > 0 && (
      <div style={{ marginTop: 12 }}>{threads.map(t => (
        <button key={t.id} className="press" onClick={() => onPick({ kind: 'row', id: t.id })} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 0', fontSize: 14, fontWeight: 500, color: INK }}><LevelMark k="thread" />{t.name}{t.b ? <span style={{ fontWeight: 400, fontSize: 12, color: INK2 }}>· ended</span> : null}</button>))}</div>
    )}

    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }}>
      {pick.day && pick.day <= todayStr() && hasDay(pick.day, state.days, items) ? <button className="press" onClick={() => onDay(pick.day!)} style={{ fontSize: 14, color: INK2, minHeight: 40 }}>Open {fmtD(dn(pick.day))} ›</button> : <span />}
      <button className="press" onClick={remove} style={{ fontSize: 14, minHeight: 40, color: sure ? '#B5483A' : INK2 }}>{sure ? 'Tap again to remove' : 'Remove'}</button>
    </div>
  </>);
};

/** Which arcs another app's dumps say something about: training notes belong under Jumping, not under the family. */
const SRC_ARCS: Record<string, string[]> = { wings: ['arc-jump'], mila: ['arc-fam'], arcs: ['arc-ppl', 'arc-kat'], kaishi: ['arc-self', 'arc-apps'] };
const fits = (i: { meta?: Record<string, unknown> }, arc?: string) => !arc || typeof i.meta?.src !== 'string' || (SRC_ARCS[i.meta.src] ?? [arc]).includes(arc);

/** What was written on a day (for one arc, or everything): the day note, dumps about it, Past answers, and the circles logged with notes. */
const dayBits = (d: string, days: ReturnType<typeof useApp>['state']['days'], items: ReturnType<typeof useItems>['items'], arc?: string) => {
  const v = days[d], out: { k: string; t: string }[] = [];
  if (v?.note?.trim()) out.push({ k: 'the day, told', t: v.note.trim() });
  for (const i of items) if (i.kind === 'dump' && i.body.trim() && fits(i, arc) && (i.day === d || (i.meta?.to && i.day <= d && d <= String(i.meta.to)))) out.push({ k: srcOf(i) ?? 'dump', t: i.body.trim() });
  for (const i of items) if (i.kind === 'past' && i.day === d && i.body.trim()) out.push({ k: String(i.title ?? 'answer'), t: i.body.trim() });
  for (const e of v?.events ?? []) if (isStim(e.type) && e.notes?.trim()) out.push({ k: e.category, t: e.notes.trim() });
  return out;
};

/** Whether the day page would have anything on it. */
const hasDay = (d: string, days: ReturnType<typeof useApp>['state']['days'], items: ReturnType<typeof useItems>['items']) =>
  !!days[d]?.events.length || Object.keys(days[d]?.answers ?? {}).length > 0 || dayBits(d, days, items).length > 0;

const inp: React.CSSProperties = { background: 'transparent', border: 0, borderBottom: '1px solid rgba(43,50,71,.14)', borderRadius: 0, fontSize: 15, color: INK, height: 36, outline: 0, fontFamily: 'inherit' };
const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11.5, color: INK2 }}>{k}{children}</label>
);
export { ds };
