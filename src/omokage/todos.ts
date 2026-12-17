// Home's to-do list. It owns no schedule: it asks a few sources what is open today and sorts the answers into groups.
//  - habits: the three things the app exists for, plus tonight's optional extras (nothing here carries over; a missed day just lapses)
//  - rhythms: anchor questions that are due (they persist until answered, nudged back by "too soon" / "not relevant")
// A future source (manual tasks, say) is one more function that returns items.
import { useApp } from '../store';
import { useItems } from './items';
import { useAnchorStatus, useAnswers } from './qa';
import { isPulseDay } from './daily';
import { lastWritten } from './reminders';
import { reviewDue, useProposals } from './threads';
import { dayNow, dstr, todayStr, type Mode } from './skins';

export interface Todo { label: string; done: boolean; act: () => void; hint?: string }
type Go = (m: Mode, patch?: Record<string, unknown>) => void;

export const useTodos = (go: Go, onPulse: () => void) => {
  const { state } = useApp();
  const { items } = useItems();
  const answers = useAnswers();
  const { due } = useAnchorStatus();
  const today = todayStr(), td = state.days[today];

  // source: daily habits
  const nq = state.config.daily_questions.length, answered = Object.keys(td?.answers ?? {}).length;
  const inbox = items.filter(i => i.kind === 'future' && (i.board || 'Inbox') === 'Inbox').length;
  const { open } = useProposals();
  const lw = lastWritten(state.days, items), dumpedWeek = !!lw && (Date.parse(today) - Date.parse(lw)) / 864e5 < 7;
  const monday = (() => { const d = dayNow(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dstr(d); })();
  const qWeek = new Set(answers.filter(a => a.day >= monday && a.day <= today).map(a => a.day)).size;
  const told = !!td?.note?.trim(), ansToday = answers.some(a => a.day === today);
  const critical: Todo[] = [
    ...(isPulseDay(today) ? [{ label: answered >= nq ? 'Pulse, done' : answered ? `Pulse · ${nq - answered} left` : 'Pulse', done: answered >= nq, act: () => onPulse() }] : []),
    { label: dumpedWeek ? 'Dumped this week' : 'Dump something this week', done: dumpedWeek, act: () => go('present') },
    ...(reviewDue(open) ? [{ label: `Review · ${open.length}`, done: false, act: () => go('past') }] : []),
    { label: qWeek >= 2 ? `Questions this week · ${qWeek} of 2` : `Answer a question · ${qWeek} of 2 this week`, done: qWeek >= 2, act: () => go('past') },
  ];
  const optional: Todo[] = [
    { label: told ? 'The day, told' : 'Tell the day', done: told, act: () => go('present') },
    ...(inbox ? [{ label: `Sort ${inbox} inbox idea${inbox > 1 ? 's' : ''}`, done: false, act: () => go('future') }] : []),
    ...(!isPulseDay(today) ? [{ label: answered >= nq ? 'Pulse, done' : 'Add a pulse', done: answered >= nq, act: () => onPulse() }] : []),
    ...(!ansToday && qWeek >= 2 ? [{ label: 'Tonight’s question', done: false, act: () => go('past') }] : []),
  ];

  // source: the rhythm engine. Home shows only the most overdue anchor (a tap opens it); the rest wait in Past › More questions › Due.
  const first = due[0];
  const dueItems: Todo[] = first ? [{ label: first.a.text, done: false, hint: due.length > 1 ? `+${due.length - 1} more` : undefined, act: () => go('past', { 'past.w': { q: first.a.text } }) }] : [];

  return { critical, optional, due: dueItems, inbox };
};
