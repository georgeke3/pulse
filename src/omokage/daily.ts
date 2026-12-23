// What still counts against today: the number on the app icon. supabase/functions/omokage-remind mirrors this rule.
// Nothing here is a daily chore any more (claude/threads-model-01): the pulse runs on chosen weekdays, a dump is asked for
// once a week, and review only shows up when enough has piled up for it.
export interface DailyInput {
  today: string;                 // omokage day, yyyy-mm-dd
  answered: number;              // evening pulse questions answered today
  questions: number;             // how many the pulse has
  pulseDays: number[];           // weekdays the pulse runs (0 = Sunday)
  lastWritten: string | null;    // newest day with a dump or a day note
  question: boolean;             // a question is open and unanswered (most days there is none)
  review: boolean;               // the reader's suggestions add up to enough to look at
}

export const mondayOf = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return t.toISOString().slice(0, 10);
};
export const weekdayOf = (day: string) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
const daysBetween = (a: string, b: string) => { const p = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); };

export const PULSE_DAYS_KEY = 'omk_pulse_days';
export const DEFAULT_PULSE_DAYS = [0, 2, 4];
export const getPulseDays = (): number[] => { try { const v = JSON.parse(localStorage.getItem(PULSE_DAYS_KEY) || 'null'); return Array.isArray(v) && v.every(n => Number.isInteger(n) && n >= 0 && n < 7) ? v : DEFAULT_PULSE_DAYS; } catch { return DEFAULT_PULSE_DAYS; } };
export const setPulseDays = (v: number[]) => { try { localStorage.setItem(PULSE_DAYS_KEY, JSON.stringify([...new Set(v)].sort())); } catch { /* private mode */ } };
export const isPulseDay = (day: string, days = getPulseDays()) => days.includes(weekdayOf(day));

export const dailyOpen = ({ today, answered, questions, pulseDays, lastWritten, question, review }: DailyInput): string[] => {
  return [
    ...(pulseDays.includes(weekdayOf(today)) && answered < questions ? ['Pulse'] : []),
    ...(!lastWritten || daysBetween(lastWritten, today) >= 7 ? ['Dump'] : []),
    ...(question ? ['A question'] : []),
    ...(review ? ['Review'] : []),
  ];
};
