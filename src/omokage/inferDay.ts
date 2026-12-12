// "Fill in the day": Claude reads what you wrote about a day and suggests the load / rest entries that are missing.
// Whatever is already logged is treated as true and is never repeated; only the gaps are filled. Opt-in, after the day is told.
// Every run is logged (pulse_inference_log) and every added event carries custom_data.ai = {sid, cat, pct}, so a later review can
// tell accepted / edited / deleted apart. Backtest (claude/backtest-01-day-dump-inference.md): the note carries real signal for total load.
import { generateText } from '../claude';
import { cloud } from '../cloudClient';
import { subjectiveFor } from '../intensity';
import type { AppState, Duration, Event } from '../types';
import { BANDS, loadOf, sideTotal, snap } from './load';
import { isStim } from './special';
import { sameName, type Stimulus } from './stimuli';

export interface Suggestion { stim: Stimulus; pct: number; why: string }
export interface Inferred { events: Suggestion[]; dropped: number; raw: string; kept: { cat: string; type: string; pct: number }[]; examples: string[] }

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const word = (t: string) => (t === 'training' ? 'load' : 'rest');
const line = (e: Event) => `- ${e.category} (${word(e.type)}) ${loadOf(e) ?? '?'}%`;
const sleepOf = (ev: Event[]) => { const s = ev.find(e => e.type === 'sleep'); return s ? loadOf(s) : null; };

/** 'suggested' while an AI-added event is untouched, 'edited' once its category or % changed, null for everything else. */
export const aiState = (e: Event): 'suggested' | 'edited' | null => {
  const a = e.custom_data?.ai as { cat?: string; pct?: number } | undefined;
  if (!a) return null;
  return a.cat === e.category && a.pct === loadOf(e) ? 'suggested' : 'edited';
};

/** Recent days with a written note and real percentages, never ones that still hold unreviewed AI entries. */
const examplesFor = (days: AppState['days'], day: string, n = 8) => {
  const out: { d: string; text: string }[] = [];
  for (const d of Object.keys(days).sort().reverse()) {
    if (d === day) continue;
    const x = days[d], note = x.note?.trim() ?? '';
    const st = x.events.filter(e => isStim(e.type));
    if (note.length < 8 || st.length < 3 || st.some(e => loadOf(e) == null) || st.some(e => aiState(e) === 'suggested')) continue;
    const sl = sleepOf(x.events);
    out.push({ d, text: [`### Example`, `What they wrote: ${clip(note, 600)}`, 'What they logged:', ...st.map(line),
      `Totals: load ${sideTotal(x.events, 'training')}%, rest ${sideTotal(x.events, 'recovery')}%${sl != null ? `, plus sleep reserve ${sl}%` : ''}`].join('\n') });
    if (out.length >= n) break;
  }
  return out;
};

const levelFor = (days: AppState['days'], s: Stimulus) => {
  for (const d of Object.keys(days).sort().reverse())
    for (const e of [...days[d].events].reverse())
      if (e.type === s.type && (e.custom_data?.sid ? e.custom_data.sid === s.id : sameName(e.category, s.name)) && e.objectiveIntensity > 0) return Math.max(1, Math.min(10, Math.round(e.objectiveIntensity)));
  return 4;
};

const buildPrompt = (days: AppState['days'], day: string, stims: Stimulus[], ex: { d: string; text: string }[]) => {
  const x = days[day], note = x?.note?.trim() ?? '', st = (x?.events ?? []).filter(e => isStim(e.type)), sl = sleepOf(x?.events ?? []);
  const avg = (f: (e: Event[]) => number) => (ex.length ? Math.round(ex.reduce((a, e) => a + f(days[e.d].events), 0) / ex.length / 5) * 5 : null);
  const tl = avg(ev => sideTotal(ev, 'training')), tr = avg(ev => sideTotal(ev, 'recovery'));
  return `You fill in the load and rest log for one day of a personal journal app, using what the person wrote about that day.

How the log works:
- Each entry is a circle (a category) plus a percentage of one day's capacity. 100% load = the most stress they can take in one day and still fully recover by tomorrow. 100% rest = enough rest to fully undo a 100% load day. Daily totals can pass 100%.
- Size anchors: ${BANDS.training.map((b, i) => `${i ? BANDS.training[i - 1].to : 0}-${b.to}% ${b.label.toLowerCase()}`).join('; ')}. Use steps of 5.
- Sleep is logged separately and already counts as rest. Never output sleep, wins or gratitude.

Their circles (use these exact names, nothing else):
${stims.map(s => `- ${s.name} (${word(s.type)})`).join('\n')}

${ex.length ? `Examples of days they logged themselves, to learn their scale:\n\n${ex.map(e => e.text).join('\n\n')}\n` : ''}
### The day to fill in
What they wrote: ${note ? clip(note, 1500) : '(nothing)'}
${st.length ? `Already logged (true; keep it, never repeat or duplicate it):\n${st.map(line).join('\n')}\nSo far: load ${sideTotal(x.events, 'training')}%, rest ${sideTotal(x.events, 'recovery')}%` : 'Nothing logged yet.'}
${sl != null ? `Last night's sleep reserve: ${sl}% (already counted as rest).` : ''}

Add only entries the writing supports that are not already logged. ${tl != null && tr != null ? `Their days usually total about ${tl}% load and ${tr}% rest (sleep not included). Land near that unless the writing clearly points elsewhere.` : ''} A bad day is heavier and a calm day lighter; a line like "tough" alone still means a heavy day. If the writing is too thin to support anything more, return an empty list rather than inventing. At most 8 entries.

Reply with JSON only, no other text:
{"events":[{"category":"<exact circle name>","type":"load" or "rest","pct":25,"why":"at most 8 words"}]}`;
};

const parse = (raw: string): { category?: unknown; type?: unknown; pct?: unknown; why?: unknown }[] => {
  const a = raw.indexOf('{'), b = raw.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('Claude did not answer in the expected form.');
  const j = JSON.parse(raw.slice(a, b + 1)) as { events?: unknown };
  if (!Array.isArray(j.events)) throw new Error('Claude did not answer in the expected form.');
  return j.events;
};

export const inferDay = async (days: AppState['days'], day: string, stims: Stimulus[]): Promise<Inferred> => {
  const ex = examplesFor(days, day);
  const raw = await generateText(buildPrompt(days, day, stims, ex));
  const events: Suggestion[] = []; let dropped = 0;
  for (const r of parse(raw).slice(0, 8)) {
    const name = typeof r.category === 'string' ? r.category : '', pct = typeof r.pct === 'number' ? r.pct : NaN;
    const s = stims.find(x => sameName(x.name, name));
    if (!s || !Number.isFinite(pct)) { dropped++; continue; }
    events.push({ stim: s, pct: snap(pct), why: typeof r.why === 'string' ? clip(r.why, 80) : '' });
  }
  const kept = (days[day]?.events ?? []).filter(e => isStim(e.type)).map(e => ({ cat: e.category, type: word(e.type), pct: loadOf(e) ?? 0 }));
  return { events, dropped, raw: clip(raw, 2000), kept, examples: ex.map(e => e.d) };
};

/** The event as it is stored: the same shape the Present tab writes, plus the ai marker. */
export const toEvent = (days: AppState['days'], day: string, s: Suggestion, gid: string): Omit<Event, 'id'> => {
  const lvl = levelFor(days, s.stim);
  return {
    type: s.stim.type, category: s.stim.name, intensity: subjectiveFor(lvl), objectiveIntensity: lvl, duration: '<1h' as Duration, date: day,
    custom_data: { sid: s.stim.id, load: s.pct, ai: { sid: gid, cat: s.stim.name, pct: s.pct } },
  };
};

/* ---------- felt check ---------- */
export type Felt = -1 | 0 | 1;   // -1 lighter than the number says, 0 about right, 1 heavier
const FKEY = (d: string) => `omk_felt_${d}`;
export const readFelt = (d: string): Felt | null => { try { const v = JSON.parse(localStorage.getItem(FKEY(d)) || 'null') as { v: Felt } | null; return v ? v.v : null; } catch { return null; } };
export const writeFelt = (d: string, v: Felt, bal: number) => { try { localStorage.setItem(FKEY(d), JSON.stringify({ v, bal, at: new Date().toISOString() })); } catch { /* private mode */ } };

/* ---------- log ---------- */
const QKEY = 'omk_inflog_q';
type Q = { kind: 'generate' | 'felt'; day: string; payload: object; at: string };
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
