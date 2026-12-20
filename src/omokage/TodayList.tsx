// Present › Today: the list for the day. Check things off (they cross out and sink), and pull an upcoming item in.
import { haptic } from './haptics';
import { type Row, type DayTodo } from './dayTodos';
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

export const TodayList = ({ open, done, upcoming, toggle, pull }: { open: Row[]; done: Row[]; upcoming: DayTodo[]; toggle: (id: string) => void; pull: (id: string) => void }) => {
  const row = (r: Row) => (
    <button key={r.id} className="press" onClick={() => { haptic(r.done ? 4 : 8); toggle(r.id); }} aria-pressed={r.done} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', padding: '11px 0', borderBottom: '1px solid rgba(43,50,71,.07)' }}>
      <Box on={r.done} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="it" style={{ display: 'block', fontSize: 16, lineHeight: 1.35, color: INK, opacity: r.done ? .42 : 1, textDecoration: r.done ? 'line-through' : 'none' }}>{r.title}</span>
        {r.from && !r.done && <span style={{ display: 'block', fontSize: 11, color: '#B08A3A', marginTop: 2 }}>carried over from {ago(r.from)}</span>}
      </span>
    </button>
  );
  return (
    <div>
      {open.map(row)}
      {done.map(row)}
      {upcoming.length > 0 && <div style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: INK2, margin: '22px 0 4px' }}>Upcoming</div>}
      {upcoming.map(u => (
        <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: '1px solid rgba(43,50,71,.07)' }}>
          <span style={{ width: 62, flex: 'none', fontSize: 11.5, color: u.on_day ? INK : INK2 }}>{dayLabel(u.on_day)}</span>
          <span className="it" style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.35, color: INK }}>{u.title}</span>
          <button className="press" aria-label={`Pull "${u.title}" into today`} onClick={() => { haptic(8); pull(u.id); }} style={{ flex: 'none', height: 30, padding: '0 12px', borderRadius: 15, fontSize: 12, color: INK, boxShadow: 'inset 0 0 0 1px rgba(200,161,90,.7)' }}>Today ↑</button>
        </div>
      ))}
    </div>
  );
};
