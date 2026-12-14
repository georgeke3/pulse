import { useRef, useState } from 'react';
import { useApp } from '../store';
import type { Event } from '../types';
import { ActionBar } from './Actions';
import { bandOf, computeBalance, tone } from './balanceMath';
import { haptic } from './haptics';
import { aiMark, logInference, reassign, type AiMark } from './inferDay';
import { loadOf, snap } from './load';
import { Sheet } from './Sheet';
import { EMBER, INK, INK2, SKY } from './skins';
import { useStimuli } from './stimuli';

const signed = (n: number) => `${n < 0 ? '−' : n > 0 ? '+' : ''}${Math.abs(Math.round(n))}`;
const side = (t: string) => (t === 'training' ? 'load' : 'rest');
const snapshot = (e: Event) => ({ cat: e.category, type: e.type, pct: loadOf(e) ?? 0, time: (e.custom_data?.time as string | undefined) ?? '', note: e.notes ?? '' });
type Snap = ReturnType<typeof snapshot>;

/** What changed between what the model proposed and what the entry is now: one object per entry, only the fields that differ. */
const diffOf = (o: AiMark, now: Snap) => {
  const d: Record<string, { from: unknown; to: unknown }> = {};
  if (o.cat !== now.cat) d.category = { from: o.cat, to: now.cat };
  if (o.type && o.type !== now.type) d.type = { from: o.type, to: now.type };
  if (o.pct !== now.pct) d.pct = { from: o.pct, to: now.pct };
  if ((o.time ?? '') !== now.time) d.time = { from: o.time ?? '', to: now.time };
  if ((o.note ?? '') !== now.note) d.note = { from: o.note ?? '', to: now.note };
  return d;
};

/** Every entry "Fill in the day" added, editable in place: circle (either side), %, time, note, delete. What you change is logged next to what was proposed. */
export const AiReview = ({ day, gid, onClose }: { day: string; gid?: string; onClose: () => void }) => {
  const { state, updateEvent, deleteEvent } = useApp();
  const stims = useStimuli();
  const [pick, setPick] = useState<string | null>(null);
  const evs = (state.days[day]?.events ?? []).filter(e => aiMark(e) && (!gid || aiMark(e)!.sid === gid))
    .sort((a, b) => String(a.custom_data?.time ?? '99').localeCompare(String(b.custom_data?.time ?? '99')));
  const seen = useRef(new Map<string, AiMark>());   // originals of everything shown, so a deleted entry can still be logged
  evs.forEach(e => seen.current.set(e.id, aiMark(e)!));
  const pool = stims.active.filter(s => s.name.trim().toLowerCase() !== 'sleep');
  const bal = computeBalance(state.days, day).series.at(-1);

  const put = (e: Event, p: Partial<Snap>) => updateEvent(day, {
    ...e, notes: p.note !== undefined ? (p.note.trim() ? p.note : undefined) : e.notes,
    custom_data: { ...e.custom_data, ...(p.pct !== undefined ? { load: p.pct } : {}), ...(p.time !== undefined ? (p.time ? { time: p.time } : {}) : {}) },
  });
  const del = (e: Event) => {
    haptic(10);
    void logInference('edit', day, { gid: aiMark(e)!.sid, action: 'delete', was: snapshot(e), proposed: aiMark(e) });
    deleteEvent(day, e.id);
  };
  const close = () => {
    const changes = evs.map(e => ({ proposed: aiMark(e)!, now: snapshot(e), changed: diffOf(aiMark(e)!, snapshot(e)) }));
    const touched = changes.filter(c => Object.keys(c.changed).length);
    void logInference('edit', day, { gid: gid ?? null, action: 'review', total: evs.length, edited: touched.length, changes: touched });
    onClose();
  };

  return (
    <Sheet mode="present">
      <div style={{ position: 'relative', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '12px 24px 0' }}>
        <span className="caps">Added to the day</span>
        {bal && <span style={{ fontSize: 13, color: INK2 }}><b style={{ color: { load: EMBER, rest: SKY, even: INK }[tone(bal.bal)], fontWeight: 600 }}>{signed(bal.bal)}</b> · {bandOf(bal.bal).label}</span>}
      </div>
      <div className="scroll" style={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', padding: '10px 24px 24px' }}>
        {evs.length === 0 && <div className="it" style={{ fontSize: 16, color: INK2, padding: '24px 0' }}>Nothing left here.</div>}
        {evs.map(e => {
          const pct = loadOf(e) ?? 0, col = e.type === 'training' ? EMBER : SKY, open = pick === e.id;
          return (
            <div key={e.id} style={{ padding: '12px 0', borderBottom: '1px solid rgba(43,50,71,.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button className="press" onClick={() => setPick(open ? null : e.id)} aria-label={`Change circle, now ${e.category} ${side(e.type)}`} style={{ flex: 1, minWidth: 0, minHeight: 44, display: 'flex', alignItems: 'baseline', gap: 8, textAlign: 'left' }}>
                  <span className="serif" style={{ fontSize: 19, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.category}</span>
                  <span className="caps" style={{ color: col }}>{side(e.type)}</span>
                  <span style={{ fontSize: 12, color: INK2 }}>{open ? '▴' : '▾'}</span>
                </button>
                <button className="chip press" aria-label="Less" style={{ width: 40, height: 40, padding: 0 }} onClick={() => { haptic(6); put(e, { pct: Math.max(5, snap(pct - 5)) }); }}>−</button>
                <b style={{ width: 46, textAlign: 'center', fontSize: 16, color: col, fontWeight: 600 }}>{pct}%</b>
                <button className="chip press" aria-label="More" style={{ width: 40, height: 40, padding: 0 }} onClick={() => { haptic(6); put(e, { pct: Math.min(100, snap(pct + 5)) }); }}>+</button>
              </div>
              {open && (
                <div style={{ margin: '4px 0 8px' }}>
                  {(['training', 'recovery'] as const).map(t => (
                    <div key={t} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', margin: '6px 0' }}>
                      <span className="caps" style={{ width: 36, color: t === 'training' ? EMBER : SKY }}>{side(t)}</span>
                      {pool.filter(s => s.type === t).map(s => (
                        <button key={s.id} className={`chip press${s.id === e.custom_data?.sid && s.type === e.type ? ' on' : ''}`} onClick={() => { haptic(8); updateEvent(day, reassign(state.days, e, s)); setPick(null); }}>{s.name}</button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 2 }}>
                <input type="time" defaultValue={String(e.custom_data?.time ?? '')} key={`${e.id}-t-${e.custom_data?.time ?? ''}`} onBlur={ev => { if (ev.target.value !== (e.custom_data?.time ?? '')) put(e, { time: ev.target.value }); }}
                  aria-label="Time" style={{ border: 0, outline: 0, borderRadius: 0, padding: 0, height: 40, width: 104, flex: 'none', fontSize: 15, color: aiMark(e)?.timeGuess && e.custom_data?.time === aiMark(e)?.time ? INK2 : INK, background: 'transparent' }} />
                <input defaultValue={e.notes ?? ''} key={`${e.id}-n`} placeholder="note" onBlur={ev => { if (ev.target.value !== (e.notes ?? '')) put(e, { note: ev.target.value }); }}
                  aria-label="Note" style={{ border: 0, outline: 0, borderRadius: 0, padding: 0, flex: 1, minWidth: 0, height: 40, fontSize: 15, color: INK, background: 'transparent', borderBottom: '1px solid rgba(43,50,71,.14)' }} />
                <button className="press" onClick={() => del(e)} aria-label={`Delete ${e.category}`} style={{ width: 40, height: 40, fontSize: 20, color: INK2 }}>×</button>
              </div>
            </div>
          );
        })}
      </div>
      <ActionBar cancel="Done" onCancel={close} />
    </Sheet>
  );
};
