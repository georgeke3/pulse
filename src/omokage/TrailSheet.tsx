// The half sheet that opens from the trail: read what a stretch was (your own lines), and reshape it by hand —
// rename, re-date, set weight and tone, add a chapter, remove. Removing archives (voided_at); nothing is hard-deleted.
import { useEffect, useState } from 'react';
import { useItems } from './items';
import { haptic } from './haptics';
import { newId, useThreads, type TRow } from './threads';
import { dn, ds, fmtD, type Model } from './trailModel';
import { EMBER, INK, INK2, SKY, todayStr } from './skins';

export type Pick = { kind: 'row' | 'item'; id: string; day?: string };
const TONES: [number, string][] = [[-1, 'draining'], [0, 'mixed'], [1, 'fueling']];
const tcol = (t: number) => (t < -.3 ? EMBER : t > .3 ? SKY : '#9CA0AE');
const label: Record<TRow['kind'], string> = { arc: 'arc', chapter: 'chapter', thread: 'thread', spike: 'moment', dest: 'ahead' };

export const TrailSheet = ({ pick, model, onClose, onPick, onFly, onDay }: { pick: Pick; model: Model; onClose: () => void; onPick: (p: Pick) => void; onFly: (a: number, b: number) => void; onDay: (d: string) => void }) => {
  const { live, put, patch } = useThreads();
  const { items, update } = useItems();
  const [sure, setSure] = useState(false);
  useEffect(() => { setSure(false); }, [pick.id]);
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); }, [sure]);

  const wrap = (body: React.ReactNode) => (
    <>
      <div onPointerDown={onClose} style={{ position: 'fixed', inset: 0, zIndex: 19 }} />
      <div className="scroll" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, maxWidth: 520, margin: '0 auto', zIndex: 20, maxHeight: '72vh', overflowY: 'auto', background: 'rgba(255,255,255,.97)', borderRadius: '20px 20px 0 0', boxShadow: '0 -10px 40px rgba(43,50,71,.16)', padding: '10px 22px calc(var(--bot) + 18px)', animation: 'enter .3s var(--ease)' }}>
        <div style={{ width: 38, height: 4, borderRadius: 2, background: 'rgba(43,50,71,.18)', margin: '0 auto 12px' }} />
        {body}
      </div>
    </>
  );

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
  const span = r.a ? (r.kind === 'spike' || r.kind === 'dest' ? fmtD(dn(r.a), true) : `${fmtD(dn(r.a))} – ${r.b ? fmtD(dn(r.b), true) : 'now'}`) : '';

  return wrap(<>
    <div style={{ fontSize: 12.5, color: INK2, display: 'flex', gap: 8 }}>{arc && arc.id !== r.id ? <button className="press" onClick={() => onPick({ kind: 'row', id: arc.id })} style={{ color: INK2, textDecoration: 'underline', textDecorationColor: 'rgba(100,107,126,.3)' }}>{arc.name}</button> : null}<span>{label[r.kind]}{r.rem ? ' · remembered later' : ''}</span></div>
    <input key={r.id} defaultValue={r.name} onBlur={e => { const v = e.target.value.trim(); if (v && v !== r.name) patch(r.id, { name: v }); }} aria-label="Name"
      className="serif" style={{ ...inp, width: '100%', fontSize: 26, lineHeight: 1.15, margin: '2px 0 4px', padding: 0, border: 0 }} />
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

    {(r.quotes ?? []).map((q, k) => (
      <blockquote key={k} className="it" style={{ margin: '14px 0 0', fontSize: 17, lineHeight: 1.45, color: INK }}>“{q.t}”<span style={{ display: 'block', fontStyle: 'normal', fontSize: 12, color: INK2, marginTop: 3 }}>{fmtD(dn(q.d), true)}</span></blockquote>
    ))}

    {r.kind === 'arc' && (
      <div style={{ marginTop: 10 }}>
        {kids.map(c => (
          <button key={c.id} className="press" onClick={() => { const a = dn(c.a!), b = c.b ? dn(c.b) : model.now; onFly(a, b); }} style={{ display: 'flex', width: '100%', justifyContent: 'space-between', gap: 12, padding: '11px 0', borderTop: '1px solid rgba(43,50,71,.08)', textAlign: 'left' }}>
            <span className="it" style={{ fontSize: 16 }}>{c.name}</span><span style={{ fontSize: 12, color: INK2, whiteSpace: 'nowrap' }}>{fmtD(dn(c.a!))} – {c.b ? fmtD(dn(c.b)) : 'now'}</span>
          </button>))}
        <button className="press" onClick={addChapter} style={{ display: 'block', padding: '12px 0', borderTop: '1px solid rgba(43,50,71,.08)', width: '100%', textAlign: 'left', fontSize: 14, color: INK2 }}>+ chapter starting today</button>
      </div>
    )}
    {threads.length > 0 && (
      <div style={{ marginTop: 12 }}>{threads.map(t => (
        <button key={t.id} className="press" onClick={() => onPick({ kind: 'row', id: t.id })} style={{ display: 'block', padding: '9px 0', fontSize: 14, color: INK }}>{t.name}</button>))}</div>
    )}

    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }}>
      {pick.day && pick.day <= todayStr() ? <button className="press" onClick={() => onDay(pick.day!)} style={{ fontSize: 14, color: INK2, minHeight: 40 }}>Open {fmtD(dn(pick.day))} ›</button> : <span />}
      <button className="press" onClick={remove} style={{ fontSize: 14, minHeight: 40, color: sure ? '#B5483A' : INK2 }}>{sure ? 'Tap again to remove' : 'Remove'}</button>
    </div>
  </>);
};

const inp: React.CSSProperties = { background: 'transparent', border: 0, borderBottom: '1px solid rgba(43,50,71,.14)', borderRadius: 0, fontSize: 15, color: INK, height: 36, outline: 0, fontFamily: 'inherit' };
const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11.5, color: INK2 }}>{k}{children}</label>
);
export { ds };
