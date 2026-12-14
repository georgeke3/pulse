// "Fill in the day": Claude reads what you wrote about a day and suggests the load / rest entries that are missing.
// Whatever is already logged is treated as true and is never repeated; only the gaps are filled. Opt-in, after the day is told.
// Every run is logged (pulse_inference_log) and every added event carries custom_data.ai = {sid, cat, pct}, so a later review can
// tell accepted / edited / deleted apart. Backtest (claude/backtest-01-day-dump-inference.md): the note carries real signal for total load.
import { generateText } from '../claude';
import { cloud } from '../cloudClient';
import { subjectiveFor } from '../intensity';
import type { AppState, Duration, Event } from '../types';
import { loadOf, sideTotal, snap } from './load';
import { hhmm } from './skins';
import { isStim } from './special';
import { sameName, type Stimulus } from './stimuli';

export interface Suggestion { stim: Stimulus; pct: number; why: string; note?: string; time?: string; guessed?: boolean }
export interface Inferred { events: Suggestion[]; dropped: number; raw: string; kept: { cat: string; type: string; pct: number }[]; examples: string[]; ratings: [number, number]; targets: [number, number] }

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const word = (t: string) => (t === 'training' ? 'load' : 'rest');
const line = (e: Event) => `- ${e.category} (${word(e.type)}) ${loadOf(e) ?? '?'}%`;

/** What the model proposed for an entry, kept on the event so any later change can be read off against it. */
export type AiMark = { sid: string; cat: string; pct: number; type?: 'training' | 'recovery'; time?: string; note?: string; timeGuess?: boolean };
export const aiMark = (e: Event): AiMark | undefined => e.custom_data?.ai as AiMark | undefined;
/** 'suggested' while an AI-added event is untouched, 'edited' once anything about it changed, null for everything else. */
export const aiState = (e: Event): 'suggested' | 'edited' | null => {
  const a = aiMark(e);
  if (!a) return null;
  const same = a.cat === e.category && a.pct === loadOf(e) && (a.type === undefined || a.type === e.type)
    && (a.time === undefined || a.time === e.custom_data?.time) && (a.note === undefined || (a.note ?? '') === (e.notes ?? ''));
  return same ? 'suggested' : 'edited';
};

type Ex = { d: string; text: string; load: number; rest: number };
/** Recent days with a written note and real percentages, never ones that still hold unreviewed AI entries. */
const examplesFor = (days: AppState['days'], day: string, n = 14): Ex[] => {
  const out: Ex[] = [];
  for (const d of Object.keys(days).sort().reverse()) {
    if (d === day) continue;
    const x = days[d], note = x.note?.trim() ?? '';
    const st = x.events.filter(e => isStim(e.type));
    if (note.length < 8 || st.length < 3 || st.some(e => loadOf(e) == null) || st.some(e => aiState(e) === 'suggested')) continue;
    const load = sideTotal(st, 'training'), rest = sideTotal(st, 'recovery');
    out.push({ d, load, rest, text: `### Example (${d})\nWhat they wrote: ${clip(note, 600)}\nHow heavy it was: load ${load}%, rest ${rest}% (sleep not included)` });
    if (out.length >= n) break;
  }
  return out;
};

const pctile = (xs: number[], q: number) => { const a = [...xs].sort((p, r) => p - r), i = (a.length - 1) * q, lo = Math.floor(i); return a[lo] + (a[Math.min(lo + 1, a.length - 1)] - a[lo]) * (i - lo); };
/** 1..5 -> % of a day, read off their own days: 1 = a little under their lightest, 3 = median, 5 = well over their heaviest. */
const ratingToPct = (xs: number[], r: number) => {
  const q = r <= 1 ? Math.max(5, Math.min(...xs) - 10) : r === 2 ? pctile(xs, .25) : r === 3 ? pctile(xs, .5) : r === 4 ? pctile(xs, .75) : Math.max(...xs) + 20;
  return snap(q);
};
/** How big a circle usually is for them (median of its recent entries), 25 when there is no history. */
const typicalPct = (days: AppState['days'], s: Stimulus) => {
  const v: number[] = [];
  for (const d of Object.keys(days).sort().reverse().slice(0, 45))
    for (const e of days[d].events) if (e.type === s.type && (e.custom_data?.sid === s.id || sameName(e.category, s.name)) && aiState(e) !== 'suggested') { const p = loadOf(e); if (p != null) v.push(p); }
  return v.length ? pctile(v, .5) : 25;
};

const levelFor = (days: AppState['days'], s: Stimulus) => {
  for (const d of Object.keys(days).sort().reverse())
    for (const e of [...days[d].events].reverse())
      if (e.type === s.type && (e.custom_data?.sid ? e.custom_data.sid === s.id : sameName(e.category, s.name)) && e.objectiveIntensity > 0) return Math.max(1, Math.min(10, Math.round(e.objectiveIntensity)));
  return 4;
};

const buildPrompt = (days: AppState['days'], day: string, stims: Stimulus[], ex: Ex[]) => {
  const x = days[day], note = x?.note?.trim() ?? '', st = (x?.events ?? []).filter(e => isStim(e.type));
  return `You help rate one day in a personal journal app, from what the person wrote about it.

In the app, "load" is how much stress, effort and mental weight the day put on them, and "rest" is how much real recovery the day gave them. Both are percentages of what one day can hold: 100% load is the most they can take in a day and still recover fully by tomorrow. Below are days they rated themselves.

${ex.map(e => e.text).join('\n\n')}

### The day to rate
What they wrote: ${note ? clip(note, 1500) : '(nothing)'}
${st.length ? `Already logged for this day (true):\n${st.map(line).join('\n')}` : ''}

Compare it with the example days above. Rate its load and its rest for the WHOLE day (already logged entries included) on a 1 to 5 scale relative to those examples: 1 = lighter than nearly all of them, 2 = lighter than most, 3 = about typical, 4 = heavier than most, 5 = heavier than all of them. Say which example it most resembles.

Then name which of these circles the writing supports and that are not already logged (leave the list empty if the writing is too thin; at most 6), each with a short note on what happened, in their own plain voice (under 10 words, from the writing, nothing invented), and the time of day as 24-hour HH:MM only if the writing gives a clue, otherwise null:
${stims.map(s => `- ${s.name} (${word(s.type)})`).join('\n')}

Reply with JSON only, no other text:
{"like":"<date of the most similar example>","load":<1-5>,"rest":<1-5>,"circles":[{"name":"<exact circle name>","note":"<what happened>","time":"<HH:MM or null>"}]}`;
};

const parse = (raw: string) => {
  const a = raw.indexOf('{'), b = raw.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('Claude did not answer in the expected form.');
  const j = JSON.parse(raw.slice(a, b + 1)) as { load?: unknown; rest?: unknown; circles?: unknown };
  const r = (v: unknown) => (typeof v === 'number' && v >= 1 && v <= 5 ? Math.round(v) : NaN);
  const load = r(j.load), rest = r(j.rest);
  if (Number.isNaN(load) || Number.isNaN(rest)) throw new Error('Claude did not answer in the expected form.');
  const circles = (Array.isArray(j.circles) ? j.circles : []).flatMap((c: unknown) => {
    const o = typeof c === 'string' ? { name: c } : (c && typeof c === 'object' ? c as { name?: unknown; note?: unknown; time?: unknown } : null);
    if (!o || typeof o.name !== 'string') return [];
    const m = /\s*\((load|rest)\)\s*$/i.exec(o.name), t = typeof o.time === 'string' ? /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(o.time.trim()) : null;
    return [{
      name: o.name.replace(/\s*\((load|rest)\)\s*$/i, ''), type: m ? (m[1].toLowerCase() === 'load' ? 'training' : 'recovery') as Stimulus['type'] : undefined,
      note: typeof (o as { note?: unknown }).note === 'string' ? clip(((o as { note: string }).note).trim(), 90) || undefined : undefined, time: t ? `${t[1].padStart(2, '0')}:${t[2]}` : undefined,
    }];
  });
  return { load, rest, circles };
};

/** Rate the day against their own days, turn the rating into a total from their history, then spread what is still missing over the circles named. */
export const inferDay = async (days: AppState['days'], day: string, stims: Stimulus[]): Promise<Inferred> => {
  const ex = examplesFor(days, day);
  if (ex.length < 5) throw new Error('Needs a few more fully logged days first.');
  const logged = (days[day]?.events ?? []).filter(e => isStim(e.type));
  const kept = logged.map(e => ({ cat: e.category, type: word(e.type), pct: loadOf(e) ?? 0 }));
  const have = (s: Stimulus) => logged.some(e => e.type === s.type && (e.custom_data?.sid === s.id || sameName(e.category, s.name)));
  const pool = stims.filter(s => !have(s));
  const raw = await generateText(buildPrompt(days, day, pool, ex));
  const p = parse(raw);
  const targets: [number, number] = [ratingToPct(ex.map(e => e.load), p.load), ratingToPct(ex.map(e => e.rest), p.rest)];
  const named = p.circles.slice(0, 6).map(c => pool.find(x => sameName(x.name, c.name) && (!c.type || x.type === c.type)) ?? pool.find(x => sameName(x.name, c.name)));
  const meta = (s: Stimulus) => p.circles[named.indexOf(s)];
  const dropped = named.filter(x => !x).length;
  const events: Suggestion[] = [];
  for (const type of ['training', 'recovery'] as const) {
    const need = targets[type === 'training' ? 0 : 1] - sideTotal(logged, type);
    const chosen = named.filter((s, i): s is Stimulus => !!s && s.type === type && named.indexOf(s) === i);
    if (need < 10 || !chosen.length) continue;
    const w = chosen.map(s => typicalPct(days, s)), sum = w.reduce((a, b) => a + b, 0);
    chosen.forEach((s, i) => events.push({ stim: s, pct: Math.max(5, Math.min(60, snap((w[i] / sum) * need))), why: `${type === 'training' ? 'load' : 'rest'} ${p.load}/5`, note: meta(s)?.note, time: meta(s)?.time }));
  }
  // no time in the writing: spread those entries over the waking day (09:00-20:00) so they sort sensibly; marked as guesses
  const loose = events.filter(e => !e.time);
  loose.forEach((e, i) => { e.time = hhmm(540 + Math.round(((i + 1) / (loose.length + 1)) * 660)); e.guessed = true; });
  return { events, dropped, raw: clip(raw, 2000), kept, examples: ex.map(e => e.d), ratings: [p.load, p.rest], targets };
};

/** The event as it is stored: the same shape the Present tab writes, plus the ai marker. */
export const toEvent = (days: AppState['days'], day: string, s: Suggestion, gid: string): Omit<Event, 'id'> => {
  const lvl = levelFor(days, s.stim);
  return {
    type: s.stim.type, category: s.stim.name, intensity: subjectiveFor(lvl), objectiveIntensity: lvl, duration: '<1h' as Duration, date: day,
    notes: s.note, custom_data: { sid: s.stim.id, load: s.pct, ...(s.time ? { time: s.time } : {}), ai: { sid: gid, cat: s.stim.name, pct: s.pct, type: s.stim.type, ...(s.time ? { time: s.time } : {}), note: s.note ?? '', ...(s.guessed ? { timeGuess: true } : {}) } },
  };
};

/** The same entry moved to another circle (either side): category, type and circle id change; the % and time stay, the level follows the new circle. */
export const reassign = (days: AppState['days'], e: Event, to: Stimulus): Event => ({
  ...e, type: to.type, category: to.name, objectiveIntensity: levelFor(days, to), intensity: subjectiveFor(levelFor(days, to)),
  custom_data: { ...e.custom_data, sid: to.id },
});

/* ---------- felt check ---------- */
export type Felt = -1 | 0 | 1;   // -1 lighter than the number says, 0 about right, 1 heavier
const FKEY = (d: string) => `omk_felt_${d}`;
export const readFelt = (d: string): Felt | null => { try { const v = JSON.parse(localStorage.getItem(FKEY(d)) || 'null') as { v: Felt } | null; return v ? v.v : null; } catch { return null; } };
export const writeFelt = (d: string, v: Felt, bal: number) => { try { localStorage.setItem(FKEY(d), JSON.stringify({ v, bal, at: new Date().toISOString() })); } catch { /* private mode */ } };

/* ---------- log ---------- */
const QKEY = 'omk_inflog_q';
type Q = { kind: 'generate' | 'felt' | 'edit'; day: string; payload: object; at: string };
const readQ = (): Q[] => { try { return JSON.parse(localStorage.getItem(QKEY) || '[]') as Q[]; } catch { return []; } };
const writeQ = (q: Q[]) => { try { localStorage.setItem(QKEY, JSON.stringify(q.slice(-200))); } catch { /* quota */ } };
let flushing = false;
/** Queued first so a dropped connection loses nothing; sent in order, whatever fails stays queued for the next call. */
export const logInference = async (kind: Q['kind'], day: string, payload: object): Promise<void> => {
  writeQ([...readQ(), { kind, day, payload, at: new Date().toISOString() }]);
  if (!cloud || flushing || !cloud.getSession()) return;
  flushing = true;
  try {
    for (const r of readQ()) {
      try { await cloud.request('POST', 'pulse_inference_log', { headers: { Prefer: 'return=minimal' }, body: { day: r.day, kind: r.kind, payload: r.payload, created_at: r.at } }); }
      catch { break; }
      writeQ(readQ().slice(1));
    }
  } finally { flushing = false; }
};
