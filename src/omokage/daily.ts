// What still counts against today: the number on the app icon. supabase/functions/omokage-remind mirrors this rule.
export interface DailyInput {
  today: string;                 // omokage day, yyyy-mm-dd
  answered: number;              // evening pulse questions answered today
  questions: number;             // how many the pulse has
  stimuli: number;               // load / recovery circles logged today
  answerDays: string[];          // days with an answered Past question (duplicates fine)
}

export const mondayOf = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return t.toISOString().slice(0, 10);
};

export const dailyOpen = ({ today, answered, questions, stimuli, answerDays }: DailyInput): string[] => {
  const monday = mondayOf(today);
  const week = new Set(answerDays.filter(d => d >= monday && d <= today));
  return [
    ...(answered < questions ? ['Evening pulse'] : []),
    ...(stimuli === 0 ? ['Log a stimulus'] : []),
    // two a week: once today has its answer, or the week has two, there is nothing more to do tonight
    ...(week.size < 2 && !week.has(today) ? ['Answer a question'] : []),
  ];
};
