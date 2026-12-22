// Home-screen reminders: the icon badge while the app is open, and the push subscription that keeps it right while closed.
import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { cloud, functionsUrl } from '../cloudClient';
import { dailyOpen, getPulseDays } from './daily';
import { useItems } from './items';
import { reviewDue, useProposals } from './threads';
import { useAnswers } from './qa';
import { getCutoff, todayStr } from './skins';

type BadgeNav = Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };

/** iOS only offers push to a site added to the Home Screen, so this is false in a Safari tab. */
export const canRemind = () => !!cloud && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const useBadge = () => {
  const { state } = useApp();
  const answers = useAnswers();
  const { items } = useItems();
  const { open } = useProposals();
  const [wake, setWake] = useState(0);
  useEffect(() => {
    const f = () => setWake(n => n + 1);   // also re-count on the way out, and when the day has rolled over
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  useEffect(() => {
    const today = todayStr(), td = state.days[today];
    const n = dailyOpen({
      today,
      answered: Object.keys(td?.answers ?? {}).length,
      questions: state.config.daily_questions.length,
      pulseDays: getPulseDays(),
      lastWritten: lastWritten(state.days, items),
      answerDays: answers.map(a => a.day),
      review: reviewDue(open),
    }).length;
    const nav = navigator as BadgeNav;
    void (n ? nav.setAppBadge?.(n) : nav.clearAppBadge?.())?.catch(() => undefined);
  }, [state.days, state.config.daily_questions.length, answers, items, open, wake]);
};

/** Newest day with a dump or a day note. */
export const lastWritten = (days: Record<string, { note?: string }>, items: { kind: string; day: string; meta?: Record<string, unknown> }[]) => {
  let m: string | null = null;
  for (const [d, v] of Object.entries(days)) if (v.note?.trim() && (!m || d > m)) m = d;
  for (const i of items) if (i.kind === 'dump' && !i.meta?.src && (!m || i.day > m)) m = i.day;
  return m;
};

export interface Times { morning: number | null; evening: number | null }
const KEY = 'omk_remind_times';
export const getTimes = (): Times => {
  try { return { morning: 8, evening: 21, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { morning: 8, evening: 21 }; }
};

export const currentSub = async () => (canRemind() ? (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null : null);

const save = async (sub: PushSubscription, questions: number) => {
  const j = sub.toJSON();
  await cloud!.request('POST', 'omokage_push_subs', {
    query: { on_conflict: 'endpoint' },
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: [{ endpoint: sub.endpoint, p256dh: j.keys!.p256dh, auth: j.keys!.auth, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, cutoff: getCutoff(), questions, pulse_days: getPulseDays(), ...getTimes() }],
  });
};

/** Keep the server's copy of this device current (time zone, day cutoff, reminder hours). */
export const refreshSub = async (questions: number) => { const s = await currentSub(); if (s) await save(s, questions); };

export const setTimes = async (t: Times, questions: number) => {
  try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* private mode */ }
  await refreshSub(questions);
};

/** Must be called from a tap: iOS refuses the permission prompt otherwise. Sends a test notification when done. */
export const enableReminders = async (questions: number) => {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are off for Omokage. Turn them on in iPhone Settings.');
  const res = await fetch(functionsUrl('omokage-remind'));
  if (!res.ok) throw new Error('Could not reach the reminder service.');
  const { publicKey } = await res.json();
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey }));
  await save(sub, questions);
  const test = await fetch(functionsUrl('omokage-remind'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cloud!.getSession()!.access_token}` },
    body: JSON.stringify({ test: sub.endpoint }),
  });
  if (!test.ok) throw new Error('Reminders are on, but the test notification failed.');
};

export const disableReminders = async () => {
  const s = await currentSub();
  if (!s) return;
  await cloud!.request('DELETE', 'omokage_push_subs', { query: { endpoint: `eq.${s.endpoint}` } });
  await s.unsubscribe();
  await (navigator as BadgeNav).clearAppBadge?.();
};
