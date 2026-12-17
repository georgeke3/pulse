// Home's to-do tray: one small pill on the trail with what is open today; tap for the list. Same sources as the old calendar's list (todos.ts).
import { useState } from 'react';
import { haptic } from './haptics';
import { Sym } from './Sym';
import { useTodos, type Todo } from './todos';
import { INK2 } from './skins';
import type { Mode } from './skins';

export const TodoTray = ({ go, onPulse }: { go: (m: Mode, patch?: Record<string, unknown>) => void; onPulse: () => void }) => {
  const { critical, optional, due } = useTodos(go, onPulse);
  const [open, setOpen] = useState(false);
  const rows = (list: Todo[]) => list.filter(r => !r.done);
  const n = rows(critical).length + due.length + rows(optional).length;
  const run = (r: Todo) => { haptic(8); setOpen(false); r.act(); };
  const Row = ({ r, n: sym }: { r: Todo; n: 'dragon' | 'wisp' }) => (
    <button className="todo press" onClick={() => run(r)} style={{ height: 52 }}>
      <Sym n={sym} on={r.done} s={sym === 'dragon' ? 26 : 18} o={r.done ? .6 : .85} />
      <span className="it" style={{ fontSize: 16, flex: 1, minWidth: 0, opacity: r.done ? .45 : 1, textDecoration: r.done ? 'line-through' : 'none' }}>{r.label}</span>
      {r.hint && <span className="caps" style={{ fontSize: 8.5 }}>{r.hint}</span>}
      <span style={{ color: INK2, fontSize: 16, opacity: .6 }}>›</span>
    </button>
  );
  return (
    <>
      {n > 0 && !open && <button className="press" onClick={() => { haptic(6); setOpen(true); }} aria-label={`${n} to do`} style={{ position: 'absolute', left: 14, bottom: 8, zIndex: 3, height: 36, padding: '0 16px', borderRadius: 18, display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,.94)', boxShadow: '0 0 0 1px rgba(43,50,71,.14), 0 6px 16px rgba(43,50,71,.1)' }}>
        <Sym n="dragon" on s={18} /><span className="it" style={{ fontSize: 14 }}>{n} to do</span>
      </button>}
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: 'absolute', inset: 0, zIndex: 20, background: 'rgba(43,50,71,.28)', display: 'flex', alignItems: 'flex-end' }}>
          <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxHeight: '78%', overflowY: 'auto', background: '#FDFBF6', borderRadius: '22px 22px 0 0', padding: '18px 22px calc(var(--bot) + 8px)', boxShadow: '0 -10px 40px rgba(43,50,71,.18)' }}>
            {critical.length > 0 && <div className="caps" style={{ color: '#2B3247', marginBottom: 2 }}>today</div>}
            {critical.map(r => <Row key={r.label} r={r} n="dragon" />)}
            {due.map(r => <Row key={r.label} r={r} n="dragon" />)}
            {optional.length > 0 && <div className="caps" style={{ marginTop: 14, opacity: .75 }}>if you feel like it</div>}
            {optional.map(r => <Row key={r.label} r={r} n="wisp" />)}
          </div>
        </div>
      )}
    </>
  );
};
