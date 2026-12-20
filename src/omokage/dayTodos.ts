// Present › Today: a free-flowing to-do list. Rows live in omokage_todos and are mostly written from chat; the app only checks things off
// and pulls an upcoming item into Today.
//  - today: on the list; on_day is the day it was put there. Unchecked ones carry over, and say so.
//  - daily: every day; done_days holds the days it was done.
//  - upcoming: not yet. With on_day, it joins Today by itself on that day (and carries over if left undone).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cloud, useCloudSession } from '../cloudClient';
import { todayStr } from './skins';

export interface DayTodo { id: string; title: string; kind: 'today' | 'daily' | 'upcoming'; on_day: string | null; done_on: string | null; done_days: string[]; created_at: string }
export interface Row extends DayTodo { done: boolean; from: string | null }

const KEY = 'omokage_daytodos_v1';
const load = (): DayTodo[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

/** Sort the rows into what is on today's list (open first, carried-over ones leading, done ones last) and what is still upcoming. */
export const plan = (rows: DayTodo[], today: string) => {
  const isDone = (r: DayTodo) => (r.kind === 'daily' ? r.done_days.includes(today) : r.done_on === today);
  const onToday = rows.filter(r => r.kind === 'daily'
    || (r.kind === 'today' && (!r.done_on || r.done_on === today))
    || (r.kind === 'upcoming' && !!r.on_day && r.on_day <= today && (!r.done_on || r.done_on === today)));
  const list: Row[] = onToday.map(r => ({ ...r, done: isDone(r), from: r.kind !== 'daily' && r.on_day && r.on_day < today ? r.on_day : null }));
  const open = list.filter(r => !r.done).sort((a, b) => (a.from ? 0 : 1) - (b.from ? 0 : 1) || (a.from ?? '').localeCompare(b.from ?? '') || a.created_at.localeCompare(b.created_at));
  const done = list.filter(r => r.done).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const upcoming = rows.filter(r => r.kind === 'upcoming' && !r.done_on && !(r.on_day && r.on_day <= today))
    .sort((a, b) => (a.on_day ?? '9999').localeCompare(b.on_day ?? '9999') || a.created_at.localeCompare(b.created_at));
  return { open, done, upcoming };
};

export const useDayTodos = () => {
  const uid = useCloudSession()?.user.id;
  const [rows, setRows] = useState<DayTodo[]>(load);
  const ref = useRef(rows); ref.current = rows;
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch { /* quota */ } }, [rows]);

  useEffect(() => {
    if (!cloud || !uid) return;
    const cl = cloud;
    let dead = false;
    const run = async () => {
      try {
        const r = (await cl.request('GET', 'omokage_todos', { query: { select: 'id,title,kind,on_day,done_on,done_days,created_at', voided_at: 'is.null', limit: '500' } })) as DayTodo[] | null;
        if (!dead && r) setRows(r.map(x => ({ ...x, done_days: x.done_days ?? [] })));
      } catch (e) { console.error('daytodos sync', e); }
    };
    void run();
    // lists written from chat show up as soon as the app comes back to the front
    const wake = () => { if (!document.hidden) void run(); };
    document.addEventListener('visibilitychange', wake);
    return () => { dead = true; document.removeEventListener('visibilitychange', wake); };
  }, [uid]);

  const save = useCallback((next: DayTodo) => {
    setRows(p => p.map(x => (x.id === next.id ? next : x)));
    if (cloud && uid) cloud.request('POST', 'omokage_todos', { query: { on_conflict: 'user_id,id' }, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: [{ ...next, user_id: uid, updated_at: new Date().toISOString() }] }).catch(console.error);
  }, [uid]);

  const toggle = useCallback((id: string) => {
    const r = ref.current.find(x => x.id === id); if (!r) return;
    const t = todayStr();
    if (r.kind === 'daily') save({ ...r, done_days: r.done_days.includes(t) ? r.done_days.filter(d => d !== t) : [...r.done_days, t] });
    else save({ ...r, done_on: r.done_on === t ? null : t });
  }, [save]);
  const pull = useCallback((id: string) => {
    const r = ref.current.find(x => x.id === id); if (!r) return;
    save({ ...r, kind: 'today', on_day: todayStr() });
  }, [save]);

  const t = todayStr();
  const p = useMemo(() => plan(rows, t), [rows, t]);
  return { ...p, toggle, pull };
};
