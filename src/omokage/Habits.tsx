// Present › Habits: small things he may do on a day, or not for months. Tap logs today (tap again takes it back); hold opens the details.
// The habits themselves are rows in omokage_habits, written from chat. No streaks, no missed days, no count on the tab.
import { useCallback, useEffect, useRef, useState } from 'react';
import { cloud, useCloudSession } from '../cloudClient';
import { artUrl } from './capIcons';
import { Half } from './Half';
import { haptic } from './haptics';
import { useNavState } from './nav';
import { GOLD, INK, INK2, ago, todayStr } from './skins';

interface Block { t: 'text' | 'steps' | 'video' | 'link'; p?: string; items?: string[]; url?: string; title?: string }
interface Habit { id: string; name: string; icon: string; body: Block[]; done_days: string[]; ord: number }
const KEY = 'omokage_habits_v1';
const load = (): Habit[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

const useHabits = () => {
  const uid = useCloudSession()?.user.id;
  const [rows, setRows] = useState<Habit[]>(load);
  const ref = useRef(rows); ref.current = rows;
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch { /* full */ } }, [rows]);
  useEffect(() => {
    if (!cloud || !uid) return;
    const cl = cloud; let dead = false;
    const run = async () => {
      try {
        const r = (await cl.request('GET', 'omokage_habits', { query: { select: 'id,name,icon,body,done_days,ord', voided_at: 'is.null', order: 'ord.asc' } })) as Habit[] | null;
        if (!dead && r) setRows(r);
      } catch (e) { console.error('habits sync', e); }
    };
    void run();
    const wake = () => { if (!document.hidden) void run(); };
    document.addEventListener('visibilitychange', wake);
    return () => { dead = true; document.removeEventListener('visibilitychange', wake); };
  }, [uid]);
  const save = useCallback((h: Habit) => {
    setRows(p => p.map(x => (x.id === h.id ? h : x)));
    if (cloud && uid) cloud.request('POST', 'omokage_habits', { query: { on_conflict: 'user_id,id' }, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: [{ ...h, user_id: uid }] }).catch(console.error);
  }, [uid]);
  const toggle = useCallback((id: string) => {
    const h = ref.current.find(x => x.id === id), t = todayStr(); if (!h) return;
    save({ ...h, done_days: h.done_days.includes(t) ? h.done_days.filter(d => d !== t) : [...h.done_days, t] });
  }, [save]);
  return { rows, toggle, save };
};

const ytId = (u: string) => u.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1];
/** Plays in the sheet; the title is looked up once and kept on the habit. */
const Video = ({ b, onTitle }: { b: Block; onTitle: (t: string) => void }) => {
  const [on, setOn] = useState(false), id = ytId(b.url ?? '');
  const cb = useRef(onTitle); cb.current = onTitle;
  useEffect(() => {
    const token = cloud?.getSession()?.access_token; if (b.title || !token || !b.url) return;
    let dead = false;
    fetch('/api/unfurl', { method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ url: b.url }) })
      .then(r => (r.ok ? r.json() : null)).then(j => { const t = String(j?.link?.title ?? '').replace(/\s*-\s*YouTube\s*$/, '').trim(); if (!dead && t && t !== 'YouTube') cb.current(t); }).catch(() => undefined);
    return () => { dead = true; };
  }, [b.url, b.title]);
  if (!id) return null;
  return <div style={{ marginBottom: 18 }}>
    <div style={{ position: 'relative', aspectRatio: '16 / 9', borderRadius: 16, overflow: 'hidden', background: '#E9E6DF' }}>
      {on ? <iframe title={b.title || 'Video'} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />
        : <button className="press" aria-label="Play" onClick={() => setOn(true)} style={{ position: 'absolute', inset: 0, width: '100%' }}>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" draggable={false} onError={e => { e.currentTarget.style.visibility = 'hidden'; }} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          <span style={{ position: 'absolute', left: '50%', top: '50%', translate: '-50% -50%', width: 58, height: 58, borderRadius: '50%', background: 'rgba(253,253,251,.94)', display: 'grid', placeItems: 'center' }}><svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true"><path d="M4 2.5v17l14-8.5z" fill={INK} /></svg></span>
        </button>}
    </div>
    <a href={b.url} target="_blank" rel="noreferrer" style={{ display: 'flex', justifyContent: 'space-between', gap: 14, padding: '10px 2px 0', textDecoration: 'none', color: INK, fontSize: 14, lineHeight: 1.35 }}><span>{b.title}</span><span style={{ color: INK2, flex: 'none' }}>YouTube ↗</span></a>
  </div>;
};

const Ring = ({ on, r }: { on: boolean; r: number }) => {
  const s = r * 2 + 4, c = 2 * Math.PI * r;
  return <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', translate: '-50% -50%', rotate: '-90deg', pointerEvents: 'none' }}><circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke={GOLD} strokeWidth="2" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={on ? 0 : c} style={{ transition: `stroke-dashoffset ${on ? .6 : .25}s cubic-bezier(.3,.7,.2,1)` }} opacity={on ? 1 : 0} /></svg>;
};

export const Habits = () => {
  const { rows, toggle, save } = useHabits();
  const [openId, setOpenId] = useNavState<string | null>('present.habit', null);
  const press = useRef<{ t: number; x: number; y: number } | null>(null), skip = useRef(0);
  const stop = () => { if (press.current) clearTimeout(press.current.t); press.current = null; };
  useEffect(() => stop, []);
  const t = todayStr(), open = rows.find(h => h.id === openId);
  const last = open?.done_days.length ? [...open.done_days].sort().at(-1)! : null;
  return <>
    <div className="hb">
      {rows.map(h => { const on = h.done_days.includes(t);
        return <button key={h.id} className={on ? 'on' : ''} aria-pressed={on} onContextMenu={e => e.preventDefault()}
          onPointerDown={e => { stop(); press.current = { x: e.clientX, y: e.clientY, t: window.setTimeout(() => { skip.current = Date.now(); haptic(12); setOpenId(h.id); }, 420) }; }}
          onPointerMove={e => { const p = press.current; if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) stop(); }} onPointerUp={stop} onPointerCancel={stop}
          onClick={() => { if (Date.now() - skip.current < 700) return; haptic(on ? 4 : 14); toggle(h.id); }}>
          <span className="hb-o"><Ring on={on} r={48} /><img src={artUrl(h.icon)} alt="" draggable={false} /></span>
          <span className="hb-n">{h.name}</span>
        </button>; })}
    </div>
    {open && <Half mode="present" label={open.name} onClose={() => setOpenId(null)}>
      <div style={{ padding: '4px 22px 6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <img src={artUrl(open.icon)} alt="" draggable={false} style={{ width: 58, height: 58, objectFit: 'contain' }} />
          <span style={{ flex: 1, minWidth: 0 }}><span className="serif" style={{ display: 'block', fontSize: 24, lineHeight: 1.15 }}>{open.name}</span>{last && <span style={{ fontSize: 13, color: INK2 }}>{last === t ? 'done today' : `last ${ago(last)}`}</span>}</span>
        </div>
        {open.body.map((b, k) => b.t === 'video' ? <Video key={k} b={b} onTitle={title => save({ ...open, body: open.body.map((x, i) => (i === k ? { ...x, title } : x)) })} />
          : b.t === 'steps' ? <ol key={k} style={{ listStyle: 'none', padding: 0, marginBottom: 14 }}>{(b.items ?? []).map((s, i) => <li key={i} style={{ display: 'flex', gap: 14, padding: '9px 0', fontSize: 16, lineHeight: 1.4 }}><span className="serif" style={{ color: '#9A7A35', width: 14, flex: 'none' }}>{i + 1}</span>{s}</li>)}</ol>
          : b.t === 'link' && b.url?.startsWith('https://') ? <a key={k} href={b.url} target="_blank" rel="noreferrer" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', color: INK, fontSize: 16, textDecoration: 'none' }}><span>{b.title || b.url}</span><span style={{ color: INK2 }}>↗</span></a>
          : <p key={k} style={{ fontSize: 16, lineHeight: 1.45, marginBottom: 14 }}>{b.p}</p>)}
      </div>
    </Half>}
  </>;
};
