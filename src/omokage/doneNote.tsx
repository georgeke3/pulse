// Press and hold an item on Today: it is checked off and he can say what he did. Letting go keeps recording; one tap on the bar stops,
// and the words land under the item by themselves. The recording is owned here (not by the row), so it survives the list reordering.
import { useEffect, useRef, useState } from 'react';
import { clearDictationError, deliver, recoverJob, releaseDictation, startDictation, stopDictation, useDictation } from './dictation';
import type { useDayTodos } from './dayTodos';
import { EMBER, INK, todayStr } from './skins';

const OWNER = 'todo:note';
const join = (a: string | undefined, b: string) => (a?.trim() ? `${a.trim()} ${b}` : b);

export const useDoneNote = (todo: ReturnType<typeof useDayTodos>) => {
  const d = useDictation(), mine = d.owner === OWNER;
  const api = useRef(todo); api.current = todo;
  /** the item being talked about, and where it stood: it keeps its place until the note is in */
  const [on, setOn] = useState<{ id: string; at: number } | null>(null);
  const [lost, setLost] = useState<{ id: string; day: string; job: string } | null>(null);
  useEffect(() => () => releaseDictation(OWNER), []);   // leaving the tab stops it; what was said is still saved

  const put = async (id: string, day: string, job: string, text: string) => { if (text && await deliver(job)) api.current.note(id, n => join(n, text), day); };
  const start = async (id: string, at: number) => {
    if (d.phase !== 'idle') return;
    const day = todayStr();
    setLost(null); setOn({ id, at }); api.current.check(id);
    const r = await startDictation(OWNER);
    if (!r) { setOn(null); return; }
    try { await put(id, day, r.id, await r.done); } catch { setLost({ id, day, job: r.id }); }
    setOn(null);
  };
  const retry = async () => {
    const j = lost && d.pending.find(p => p.id === lost.job);
    if (!lost || !j) { setLost(null); return; }
    try { await put(lost.id, lost.day, j.id, await recoverJob(j, OWNER)); setLost(null); } catch { /* the bar stays, with Retry */ }
  };
  const err = d.errOwner === OWNER ? d.err : '';
  useEffect(() => { if (!err || lost) return; const t = setTimeout(clearDictationError, 5000); return () => clearTimeout(t); }, [err, lost]);
  return { on, start, retry, lost: !!lost, err, phase: mine ? d.phase : 'idle' as const, secs: d.secs, free: d.phase === 'idle', dismiss: () => { setLost(null); clearDictationError(); } };
};

const pill = { height: 52, padding: '0 22px', borderRadius: 26, display: 'flex', alignItems: 'center', gap: 12, fontSize: 15, whiteSpace: 'nowrap' } as const;

export const DoneNoteBar = ({ n }: { n: ReturnType<typeof useDoneNote> }) => {
  if (n.phase === 'idle' && !n.lost && !n.err) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 'calc(100% - 4px)', display: 'flex', justifyContent: 'center', zIndex: 3, pointerEvents: 'none' }}>
      <div aria-live="polite" style={{ pointerEvents: 'auto' }}>
        {n.phase === 'rec'
          ? <button className="press" aria-label="Stop and save the note" onClick={stopDictation} style={{ ...pill, color: '#fff', background: '#B4532F', boxShadow: '0 10px 26px rgba(43,50,71,.24)' }}>
              <i style={{ width: 9, height: 9, borderRadius: 5, background: '#fff', animation: 'omk-rec 1s ease-in-out infinite' }} />
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.floor(n.secs / 60)}:{String(n.secs % 60).padStart(2, '0')}</span>
              <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="3" fill="currentColor" /></svg>
              <style>{'@keyframes omk-rec{0%,100%{opacity:1}50%{opacity:.3}}'}</style>
            </button>
          : n.phase === 'busy'
            ? <span className="it" style={{ ...pill, color: INK, background: '#fff', boxShadow: '0 0 0 1px rgba(43,50,71,.12), 0 10px 26px rgba(43,50,71,.14)' }}>Writing it down…</span>
            : n.lost
              ? <span style={{ ...pill, gap: 4, padding: '0 8px 0 20px', color: INK, background: '#fff', boxShadow: '0 0 0 1px rgba(43,50,71,.12), 0 10px 26px rgba(43,50,71,.14)' }}>Note not saved
                  <button className="press" onClick={() => void n.retry()} style={{ height: 44, padding: '0 10px', color: EMBER, fontWeight: 600 }}>Retry</button>
                  <button className="press" aria-label="Dismiss" onClick={n.dismiss} style={{ width: 40, height: 44 }}>✕</button></span>
              : <span style={{ ...pill, color: INK, background: '#fff', boxShadow: '0 0 0 1px rgba(43,50,71,.12), 0 10px 26px rgba(43,50,71,.14)' }}>{n.err}</span>}
      </div>
    </div>
  );
};
