// The question that is open right now. They are written by the daily trail reader into omokage_questions (rules live in the table's
// comment and in omokage_curator questions/guide), at most two a week, one at a time, each with a last day. Most days there is none.
import { useEffect, useSyncExternalStore } from 'react';
import { cloud, useCloudSession } from '../cloudClient';
import { ANCHOR_BY_ID } from './anchors';
import { todayStr } from './skins';

export interface Ask { id: string; text: string; shape: string; theme: string; status: 'open' | 'answered' | 'passed'; show_from: string; until: string }
const KEY = 'omokage_questions_v1';
let rows: Ask[] = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') as Ask[]; } catch { return []; } })();
const subs = new Set<() => void>();
const put = (r: Ask[]) => { rows = r; try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* quota */ } subs.forEach(f => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
let last = 0;
const pull = async (force = false) => {
  if (!cloud || (!force && Date.now() - last < 60_000)) return;
  last = Date.now();
  try {
    const r = (await cloud.request('GET', 'omokage_questions', { query: { select: 'id,text,shape,theme,status,show_from,until', status: 'in.(open,answered)', order: 'show_from.desc', limit: '6' } })) as Ask[] | null;
    if (r) put(r);
  } catch (e) { last = 0; console.error('questions sync', e); }
};

export const isOpen = (r: Ask, today: string) => r.status === 'open' && r.show_from <= today && today <= r.until;

export const useAsk = () => {
  const uid = useCloudSession()?.user.id;
  const all = useSyncExternalStore(subscribe, () => rows), today = todayStr();
  useEffect(() => {
    if (!uid) return;
    void pull();
    const wake = () => { if (!document.hidden) void pull(); };
    document.addEventListener('visibilitychange', wake);
    return () => document.removeEventListener('visibilitychange', wake);
  }, [uid]);
  const settle = (id: string, status: 'answered' | 'passed') => {
    const r = rows.find(x => x.id === id); if (!r || r.status === status) return;
    put(rows.map(x => (x.id === id ? { ...x, status } : x)));
    const now = new Date().toISOString();
    if (cloud && uid) cloud.request('POST', 'omokage_questions', { query: { on_conflict: 'user_id,id' }, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: [{ ...r, status, user_id: uid, resolved_at: now, updated_at: now }] }).catch(console.error);
  };
  return { all, open: all.find(r => isOpen(r, today)) ?? null, settle };
};

/** The look-back questions keep their schedule, but one a week at most, so they never turn back into a daily quiz. */
export const anchorTurn = (answers: { qid: string; day: string }[], today: string) =>
  !answers.some(a => a.day < today && ANCHOR_BY_ID.has(a.qid) && (Date.parse(today) - Date.parse(a.day)) / 864e5 < 7);
