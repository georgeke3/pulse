import { describe, expect, it } from 'vitest';
import { dailyOpen, mondayOf } from './daily';

const base = { today: '2026-12-08', answered: 0, questions: 10, stimuli: 0, answerDays: [] as string[] };

describe('dailyOpen', () => {
  it('counts all three on an untouched day', () => expect(dailyOpen(base)).toHaveLength(3));
  it('keeps the pulse until every question is answered', () => expect(dailyOpen({ ...base, answered: 9 })).toContain('Evening pulse'));
  it('is empty when the day is done', () => expect(dailyOpen({ ...base, answered: 10, stimuli: 1, answerDays: ['2026-12-08'] })).toEqual([]));
  it('drops the question after two days this week', () => expect(dailyOpen({ ...base, answerDays: ['2026-12-07', '2026-12-08'] })).not.toContain('Answer a question'));
  it('ignores last week', () => expect(dailyOpen({ ...base, answerDays: ['2026-12-05', '2026-12-06'] })).toContain('Answer a question'));
  it('starts the week on Monday', () => { expect(mondayOf('2026-12-13')).toBe('2026-12-07'); expect(mondayOf('2026-12-07')).toBe('2026-12-07'); });
});
