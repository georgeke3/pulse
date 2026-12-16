import { describe, expect, it } from 'vitest';
import { dailyOpen, mondayOf } from './daily';

// 2026-12-08 is a Tuesday
const base = { today: '2026-12-08', answered: 0, questions: 10, pulseDays: [0, 2, 4], lastWritten: null as string | null, answerDays: [] as string[], review: false };

describe('dailyOpen', () => {
  it('asks for the pulse on a pulse day', () => expect(dailyOpen(base)).toContain('Pulse'));
  it('leaves the pulse alone on other days', () => expect(dailyOpen({ ...base, pulseDays: [1] })).not.toContain('Pulse'));
  it('keeps the pulse until every question is answered', () => expect(dailyOpen({ ...base, answered: 9 })).toContain('Pulse'));
  it('asks for a dump after a week of nothing', () => { expect(dailyOpen({ ...base, lastWritten: '2026-12-01' })).toContain('Dump'); expect(dailyOpen({ ...base, lastWritten: '2026-12-02' })).not.toContain('Dump'); });
  it('shows review only when due', () => { expect(dailyOpen(base)).not.toContain('Review'); expect(dailyOpen({ ...base, review: true })).toContain('Review'); });
  it('is empty when nothing is owed', () => expect(dailyOpen({ ...base, answered: 10, lastWritten: '2026-12-08', answerDays: ['2026-12-08'] })).toEqual([]));
  it('drops the question after two days this week', () => expect(dailyOpen({ ...base, answerDays: ['2026-12-07', '2026-12-08'] })).not.toContain('Answer a question'));
  it('starts the week on Monday', () => { expect(mondayOf('2026-12-13')).toBe('2026-12-07'); expect(mondayOf('2026-12-07')).toBe('2026-12-07'); });
});
