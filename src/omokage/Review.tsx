// Past › Review: what the reader suggests, one tap each (yes / tweak / no), plus questions it wants answered.
// The reader runs on its own about once a day when there is something new, or now with "read now".
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../store';
import { haptic } from './haptics';
import { Mic } from './Mic';
import { useItems } from './items';
import { applyProposal, lastReadAt, readNow, unread } from './reader';
import { useProposals, useThreads, type Proposal } from './threads';
import { build, dn, fmtD } from './trailModel';
import { LevelBadge, TrailSheet, type Pick } from './TrailSheet';
import type { TRow } from './threads';
import { EMBER, INK, INK2, SEPIA, SKY, ago, todayStr } from './skins';

const busyRef = { on: false };
/** Run the reader and file what it suggests: small steady changes apply on their own, the rest wait for review. */
export const useReader = () => {
  const { state } = useApp();
  const { items } = useItems();
  const { live, put } = useThreads();
  const { put: putP } = useProposals();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const live0 = useRef(live); live0.current = live;
  const run = useCallback(async (quiet = false) => {
    if (busyRef.on) return; busyRef.on = true; setBusy(true); if (!quiet) setMsg('');
    try {
      const today = todayStr();
      const { proposals, mark, n } = await readNow(live0.current, state.days, items, today);
      let rows = live0.current; const done: Proposal[] = [];
      for (const p of proposals) {
        if (p.kind === 'change' && p.weight <= 1) { const out = applyProposal(p, rows, today); if (out.length) { put(out); rows = [...rows.filter(r => !out.some(o => o.id === r.id)), ...out]; } done.push({ ...p, status: 'auto', resolved_at: new Date().toISOString() }); }
        else done.push(p);
      }
      putP(done); mark();
      const open = done.filter(p => p.status === 'open').length;
      if (!quiet) setMsg(open ? `Read ${n}, ${open} to look at` : `Read ${n}, nothing to change`);
    } catch (e) { if (!quiet) setMsg((e as Error).message || 'That did not work.'); }
    finally { busyRef.on = false; setBusy(false); }
  }, [state.days, items, put, putP]);
  return { run, busy, msg };
};

/** The daily read now runs as a scheduled job on the server, so this stays off; "read now" in Review still works. */
const AUTO = false;
export const useAutoRead = () => {
  const { state } = useApp();
  const { items } = useItems();
  const { run } = useReader();
  useEffect(() => {
    const t = setTimeout(() => {
      if (!AUTO) return;
      if (Date.now() - Date.parse(lastReadAt()) < 20 * 36e5) return;
      if (!unread(state.days, items).out.length) return;
      void run(true);
    }, 4000);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
};

/** When a suggested new thing happened, once that is not simply "lately". */
const span = (p: Proposal) => {
  const x = p.payload; if (p.kind !== 'new' || typeof x.a !== 'string' || (!x.b && dn(todayStr()) - dn(x.a) < 21)) return '';
  const yr = x.a.slice(0, 4) !== todayStr().slice(0, 4);
  return typeof x.b === 'string' ? `${fmtD(dn(x.a), yr)} – ${fmtD(dn(x.b), yr)}` : fmtD(dn(x.a), yr);
};
const what = (p: Proposal, name: (id?: string | null) => string) => {
  const x = p.payload;
  if (p.kind === 'question') return { k: 'a question', t: String(x.text ?? '') };
  if (p.kind === 'end') return { k: 'ending', t: `${name(p.target)} is over` };
  if (p.kind === 'change') return { k: `${name(p.target)}`, t: `${x.w >= 3 ? 'heavier' : x.w <= 1 ? 'lighter' : 'steady'}, ${x.tone < 0 ? 'draining' : x.tone > 0 ? 'fueling' : 'mixed'}` };
  return { k: `new${x.parent ? ` · in ${name(x.parent)}` : ''}`, t: String(x.name ?? '') };
};

export const Review = () => {
  const { state } = useApp();
  const { items, add } = useItems();
  const { live, put } = useThreads();
  const { open, patch: patchP } = useProposals();
  const { run, busy, msg } = useReader();
  const [pick, setPick] = useState<Pick | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const today = todayStr();
  const model = useMemo(() => build(live, today, []), [live, today]);
  const name = (id?: string | null) => live.find(r => r.id === id)?.name ?? 'something';
  const resolve = (p: Proposal, status: Proposal['status'], answer?: string) => patchP(p.id, { status, answer: answer ?? null, resolved_at: new Date().toISOString() });
  const yes = (p: Proposal, tweak = false) => {
    haptic(10);
    if (p.kind === 'question') { const a = (answers[p.id] ?? '').trim(); if (!a) return; add({ kind: 'dump', body: `${p.payload.text}\n${a}`, meta: { reply: p.id } }); resolve(p, 'accepted', a); return; }
    const out = applyProposal(p, live, today); if (out.length) put(out);
    resolve(p, tweak ? 'edited' : 'accepted');
    if (tweak && out.length) setPick({ kind: 'row', id: out.at(-1)!.id });
  };
  const no = (p: Proposal) => { haptic(6); resolve(p, 'dismissed'); };
  const lvl = (p: Proposal): TRow['kind'] | null => p.kind === 'question' ? null : p.kind === 'new' ? (p.payload.level as TRow['kind']) : (live.find(r => r.id === p.target)?.kind ?? null);
  const tone = (p: Proposal) => { const t = Number(p.payload.tone ?? 0); return t < 0 ? EMBER : t > 0 ? SKY : '#9CA0AE'; };

  return (
    <div className="screen">
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', paddingBottom: 6 }}>
        <span className="it" style={{ fontSize: 20 }}>To review</span>
        <button className="press" disabled={busy} onClick={() => { haptic(8); void run(); }} style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 14, color: SEPIA, minHeight: 40 }}>{busy ? 'reading…' : 'read now'}</button>
      </div>
      {msg && <div style={{ fontSize: 13, color: INK2, marginBottom: 6 }}>{msg}</div>}
      <div className="scroll grow" style={{ margin: '0 -24px', padding: '0 24px 16px' }}>
        {open.length === 0 && !busy && <div className="it" style={{ fontSize: 17, color: INK2, padding: '24px 0' }}>Nothing waiting. {unread(state.days, items).out.length ? 'There is new writing to read.' : `Last read ${lastReadAt() > '1971' ? ago(lastReadAt().slice(0, 10)) : 'never'}.`}</div>}
        {open.map(p => {
          const w = what(p, name);
          return (
            <div key={p.id} style={{ padding: '14px 0', borderBottom: '1px solid rgba(43,50,71,.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: INK2 }}>
                {lvl(p) && <LevelBadge k={lvl(p)!} />}
                {p.kind !== 'question' && <i style={{ width: 8, height: 8, flex: 'none', borderRadius: '50%', background: tone(p), opacity: .85 }} />}<span>{w.k}</span>
              </div>
              <div className="serif" style={{ fontSize: 19, lineHeight: 1.25, color: INK, marginTop: 3 }}>{w.t}</div>
              {span(p) && <div style={{ fontSize: 12.5, color: INK2, marginTop: 2 }}>{span(p)}</div>}
              {p.why && <div className="it" style={{ fontSize: 14, color: INK2, marginTop: 4, lineHeight: 1.4 }}>{p.why}</div>}
              {p.payload.quote && <div className="it" style={{ fontSize: 14.5, color: INK, marginTop: 6 }}>“{p.payload.quote}”</div>}
              {p.kind === 'question' && <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, marginTop: 8 }}><div style={{ flex: 1, minWidth: 0 }}><textarea value={answers[p.id] ?? ''} onChange={e => setAnswers(a => ({ ...a, [p.id]: e.target.value }))} rows={2} placeholder="Your answer" style={{ width: '100%', fontFamily: 'var(--serif)', fontSize: 16, border: 0, borderBottom: '1px solid rgba(43,50,71,.16)', background: 'transparent', resize: 'none', outline: 0, color: INK }} /></div><Mic size={44} onText={x => setAnswers(a => ({ ...a, [p.id]: (a[p.id] ?? '').trim() ? `${(a[p.id] ?? '').trimEnd()} ${x}` : x }))} /></div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button className="chip on press" onClick={() => yes(p)} style={{ height: 36, minWidth: 64 }}>{p.kind === 'question' ? 'Answer' : 'Yes'}</button>
                {p.kind !== 'question' && <button className="chip press" onClick={() => yes(p, true)} style={{ height: 36 }}>Yes, then edit</button>}
                <button className="chip press" onClick={() => no(p)} style={{ height: 36 }}>{p.kind === 'question' ? 'Skip' : 'No'}</button>
              </div>
            </div>
          );
        })}
      </div>
      {pick && <TrailSheet pick={pick} model={model} onClose={() => setPick(null)} onPick={setPick} onFly={() => setPick(null)} onDay={() => setPick(null)} />}
    </div>
  );
};
