// Present › Today: the list for the day. Check things off (they cross out and sink), pull an upcoming item in (with an undo),
// and edit, move, add or archive any item with the writing sheet (speech or typing). Press and hold to check off and say what he did.
import { useEffect, useRef, useState } from 'react';
import { haptic } from './haptics';
import { type Row, type DayTodo, type useDayTodos } from './dayTodos';
import { Typing } from './Typing';
import type { useDoneNote } from './doneNote';
import { GOLD, INK, INK2, ago, fromDstr, todayStr } from './skins';

const dayLabel = (d: string | null) => {
  if (!d) return 'someday';
  const n = Math.round((fromDstr(d).getTime() - fromDstr(todayStr()).getTime()) / 864e5);
  if (n === 1) return 'tomorrow';
  return n < 7 ? fromDstr(d).toLocaleDateString('en', { weekday: 'short' }) : fromDstr(d).toLocaleDateString('en', { month: 'short', day: 'numeric' });
};

const Box = ({ on }: { on: boolean }) => (
  <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: '50%', flex: 'none', display: 'grid', placeItems: 'center', background: on ? GOLD : 'transparent', boxShadow: on ? 'none' : `inset 0 0 0 1.5px rgba(43,50,71,.28)` }}>
    {on && <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 6.3 5 8.7l4.5-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
  </span>
);

const Head = ({ label, top = 4, onAdd }: { label: string; top?: number; onAdd: () => void }) => (
  <div style={{ display: 'flex', alignItems: 'baseline', margin: `${top}px 0 4px` }}>
    <span style={{ flex: 1, fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: INK2 }}>{label}</span>
    <button className="it press" aria-label={`Add to ${label}`} onClick={() => { haptic(4); onAdd(); }} style={{ fontSize: 15, color: INK2, padding: '11px 0 11px 24px', margin: '-7px 0' }}>+ add</button>
  </div>
);

type Ed = { id: string | null; kind: DayTodo['kind']; text: string; where: 'today' | 'upcoming'; date: string; part?: 'note' | 'item' };
const pill = (on: boolean) => ({ height: 34, padding: '0 16px', borderRadius: 17, fontSize: 14, color: INK, background: on ? 'rgba(200,161,90,.22)' : 'transparent', boxShadow: `inset 0 0 0 1px ${on ? 'rgba(200,161,90,.8)' : 'rgba(43,50,71,.18)'}` } as const);

const HOLD = 400;

export const TodayList = ({ todo, say }: { todo: ReturnType<typeof useDayTodos>; say: ReturnType<typeof useDoneNote> }) => {
  const { open, done, upcoming, toggle, pull, unpull, change, note, add, archive } = todo;
  const today = todayStr();
  // the item he is talking about stays where it was until the note is in
  const all = [...open, ...done];
  const list = say.on ? (() => { const r = all.find(x => x.id === say.on!.id); if (!r) return all; const rest = all.filter(x => x !== r); rest.splice(say.on!.at, 0, r); return rest; })() : all;
  const press = useRef<{ t?: ReturnType<typeof setTimeout>; x: number; y: number; held: boolean }>({ x: 0, y: 0, held: false });
  const let_go = () => clearTimeout(press.current.t);
  useEffect(() => let_go, []);
  const [ed, setEd] = useState<Ed | null>(null);
  const [undo, setUndo] = useState<string | null>(null);
  useEffect(() => { if (!undo) return; const t = setTimeout(() => setUndo(null), 6000); return () => clearTimeout(t); }, [undo]);

  const startEdit = (r: DayTodo) => setEd({ id: r.id, kind: r.kind, text: r.title, where: r.kind === 'upcoming' && (!r.on_day || r.on_day > todayStr()) ? 'upcoming' : 'today', date: r.kind === 'upcoming' ? (r.on_day ?? '') : (r.due_day ?? '') });
  const startNote = (r: Row) => setEd({ id: r.id, kind: r.kind, text: r.notes?.[today] ?? '', where: 'today', date: '', part: 'note' });
  const save = (text: string) => {
    if (!ed || !text.trim()) { setEd(null); return; }
    if (ed.id && ed.part === 'note') note(ed.id, () => text);
    else if (ed.id) change(ed.id, { title: text, where: ed.where, day: ed.date || null });
    else add(text, ed.where, ed.date || null);
    setEd(null);
  };

  const row = (r: Row, at: number) => (
    <div key={r.id} style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid rgba(43,50,71,.07)', background: say.on?.id === r.id ? 'rgba(208,122,85,.14)' : 'transparent', margin: '0 -10px', padding: '0 10px', borderRadius: say.on?.id === r.id ? 10 : 0, transition: 'background-color .2s' }}>
      <button className="press" aria-pressed={r.done}
        onPointerDown={e => { const p = press.current; let_go(); p.held = false; p.x = e.clientX; p.y = e.clientY; if (say.free) p.t = setTimeout(() => { p.held = true; void say.start(r.id, at); }, HOLD); }}
        onPointerMove={e => { const p = press.current; if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) let_go(); }}
        onPointerUp={let_go} onPointerCancel={let_go} onPointerLeave={let_go} onContextMenu={e => e.preventDefault()}
        onClick={() => { if (press.current.held) { press.current.held = false; return; } if (say.on?.id === r.id) return; haptic(r.done ? 4 : 8); toggle(r.id); }}
        style={{ WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none', display: 'flex', alignItems: r.done && r.notes?.[today] ? 'flex-start' : 'center', gap: 12, flex: 1, minWidth: 0, textAlign: 'left', padding: '11px 0' }}>
        <Box on={r.done} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className="it" style={{ display: 'block', fontSize: 16, lineHeight: 1.35, color: INK, opacity: r.done ? .42 : 1, textDecoration: r.done ? 'line-through' : 'none' }}>{r.title}</span>
          {r.done && r.notes?.[today] && <span style={{ display: 'block', fontSize: 13.5, lineHeight: 1.45, color: '#4A5064', marginTop: 3, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{r.notes[today]}</span>}
          {r.from && !r.done && <span style={{ display: 'block', fontSize: 11, color: '#B08A3A', marginTop: 2 }}>carried over from {ago(r.from)}</span>}
        </span>
      </button>
      <button className="press" aria-label={`Edit "${r.title}"`} onClick={() => { haptic(4); if (r.done) startNote(r); else startEdit(r); }} style={{ width: 40, height: 44, flex: 'none', color: INK2, fontSize: 18, letterSpacing: 1 }}>⋯</button>
    </div>
  );

  return (
    <div>
      <Head label="Today" onAdd={() => setEd({ id: null, kind: 'today', text: '', where: 'today', date: '' })} />
      {list.map(row)}
      <Head label="Upcoming" top={22} onAdd={() => setEd({ id: null, kind: 'upcoming', text: '', where: 'upcoming', date: '' })} />
      {upcoming.map(u => (
        <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(43,50,71,.07)' }}>
          <span style={{ width: 62, flex: 'none', fontSize: 11.5, color: u.on_day ? INK : INK2 }}>{dayLabel(u.on_day)}</span>
          <button className="it press" onClick={() => { haptic(4); startEdit(u); }} style={{ flex: 1, minWidth: 0, textAlign: 'left', padding: '11px 0', fontSize: 16, lineHeight: 1.35, color: INK }}>{u.title}</button>
          <button className="press" aria-label={`Pull "${u.title}" into today`} onClick={() => { haptic(8); pull(u.id); setUndo(u.id); }} style={{ flex: 'none', height: 30, padding: '0 12px', borderRadius: 15, fontSize: 12, color: INK, boxShadow: 'inset 0 0 0 1px rgba(200,161,90,.7)' }}>Today ↑</button>
        </div>
      ))}
      {undo && (
        <div style={{ position: 'sticky', bottom: 6, display: 'flex', justifyContent: 'center', paddingTop: 12 }}>
          <button className="press" onClick={() => { haptic(6); unpull(undo); setUndo(null); }} style={{ height: 38, padding: '0 18px', borderRadius: 19, fontSize: 13.5, color: INK, background: '#fff', boxShadow: '0 0 0 1px rgba(43,50,71,.12), 0 8px 20px rgba(43,50,71,.14)' }}>Moved to Today · Undo</button>
        </div>
      )}
      {ed && (
        <Typing key={ed.part ?? 'item'} mode="present" label={ed.part === 'note' ? 'present · note' : ed.id ? 'present · edit' : 'present · add'} prompt={ed.part === 'note' ? 'What did you do?' : ed.id ? 'Change it.' : 'What needs doing?'} placeholder="Say it or type it…" low autoFocus={false}
          initialText={ed.text}
          aside={ed.part ? (
            <div style={{ display: 'flex', gap: 8 }}>
              {(['note', 'item'] as const).map(p => <button key={p} type="button" className="press" style={pill(ed.part === p)} onClick={() => { const r = done.find(x => x.id === ed.id); if (r && ed.part !== p) { if (p === 'note') startNote(r); else setEd({ ...ed, part: 'item', text: r.title, where: 'today', date: r.due_day ?? '' }); } }}>{p === 'note' ? 'Note' : 'Item'}</button>)}
            </div>
          ) : ed.kind === 'daily' ? undefined : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="press" style={pill(ed.where === 'today')} onClick={() => setEd(e => (e ? { ...e, where: 'today' } : e))}>Today</button>
              <button type="button" className="press" style={pill(ed.where === 'upcoming')} onClick={() => setEd(e => (e ? { ...e, where: 'upcoming' } : e))}>Upcoming</button>
              {ed.where === 'upcoming' && <input type="date" aria-label="Day" value={ed.date} min={todayStr()} onChange={e => { const v = e.target.value; setEd(x => (x ? { ...x, date: v } : x)); }} style={{ height: 34, borderRadius: 17, padding: '0 10px', fontSize: 14, color: INK, border: '1px solid rgba(43,50,71,.18)', background: 'transparent' }} />}
            </div>
          )}
          onSave={t => save(t)} onCancel={() => setEd(null)} onDelete={ed.part === 'note' ? (ed.text ? () => { note(ed.id!, () => ''); setEd(null); } : undefined) : ed.id ? () => { archive(ed.id!); setEd(null); } : undefined} />
      )}
    </div>
  );
};
