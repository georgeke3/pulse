import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { haptic } from './haptics';
import { canRemind, currentSub, disableReminders, enableReminders, getTimes, setTimes, type Times } from './reminders';
import { INK2 } from './skins';

const clock = (h: number) => `${((h + 11) % 12) + 1}:00 ${h < 12 ? 'am' : 'pm'}`;

export const ReminderSettings = () => {
  const { state } = useApp();
  const nq = state.config.daily_questions.length;
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [t, setT] = useState<Times>(getTimes);
  useEffect(() => { void currentSub().then(s => setOn(!!s && Notification.permission === 'granted')); }, []);

  const toggle = async () => {
    haptic(8); setBusy(true); setMsg(null);
    try {
      if (on) { await disableReminders(); setOn(false); }
      else { await enableReminders(nq); setOn(true); setMsg('A test notification is on its way.'); }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'That did not work.');
      setOn(!!(await currentSub()));
    }
    setBusy(false);
  };
  const shift = (k: keyof Times, n: number) => {
    const h = t[k]; if (h === null) return;
    const next = { ...t, [k]: (h + n + 24) % 24 };
    haptic(6); setT(next); void setTimes(next, nq).catch(() => setMsg('Could not save the time. Try again when online.'));
  };

  return (
    <>
      <div className="caps" style={{ margin: '28px 0 6px' }}>reminders</div>
      {!canRemind()
        ? <div className="it" style={{ fontSize: 14.5, lineHeight: 1.5, color: INK2 }}>Add Omokage to your Home Screen and open it from there to turn on reminders.</div>
        : <>
          <button className="todo press" onClick={() => { void toggle(); }} disabled={busy} style={{ height: 52 }}>
            <span className="it" style={{ fontSize: 16, flex: 1, textAlign: 'left' }}>{busy ? 'One moment…' : on ? 'Turn reminders off' : 'Turn reminders on'}</span><span style={{ color: INK2 }}>›</span>
          </button>
          {on && (['morning', 'evening'] as const).map(k => t[k] !== null && (
            <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' }}>
              <span className="it" style={{ fontSize: 15, flex: 1 }}>{k === 'morning' ? 'Morning' : 'Evening'}</span>
              <button className="chip press" aria-label={`${k} earlier`} onClick={() => shift(k, -1)} style={{ width: 40, height: 40, padding: 0, fontSize: 20 }}>−</button>
              <span className="serif" style={{ fontSize: 20, minWidth: 92, textAlign: 'center' }}>{clock(t[k]!)}</span>
              <button className="chip press" aria-label={`${k} later`} onClick={() => shift(k, 1)} style={{ width: 40, height: 40, padding: 0, fontSize: 20 }}>+</button>
            </div>
          ))}
          <div className="it" style={{ fontSize: 14.5, lineHeight: 1.5, color: INK2, marginTop: 6 }}>The number on the icon is what is left today. You are only notified if something is.</div>
          {msg && <div role="status" style={{ fontSize: 13, color: INK2, marginTop: 8 }}>{msg}</div>}
        </>}
    </>
  );
};
