// The reader: Claude goes through what was written since the last read and suggests how the trail should change. It proposes,
// never decides: every suggestion waits in Past › Review (small steady changes to an existing thread apply on their own).
import { generateText } from '../claude';
import type { Item } from './items';
import { newId, type Proposal, type TRow } from './threads';
import type { AppState } from '../types';

const RKEY = 'omk_reader';
type Seen = { at: string; notes: Record<string, number> };
const readSeen = (): Seen => { try { return { at: '1970-01-01T00:00:00Z', notes: {}, ...JSON.parse(localStorage.getItem(RKEY) || '{}') }; } catch { return { at: '1970-01-01T00:00:00Z', notes: {} }; } };
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Everything written since the last read: dumps, Past answers, and day notes that are new or changed. */
export const unread = (days: AppState['days'], items: Item[]) => {
  const seen = readSeen(), out: { d: string; kind: string; text: string }[] = [], notes: Record<string, number> = { ...seen.notes };
  for (const i of items) if ((i.kind === 'dump' || i.kind === 'past') && i.at > seen.at && i.body.trim())
    out.push({ d: i.meta?.to ? `${i.day} to ${i.meta.to}` : i.day, kind: i.kind === 'dump' ? 'dump' : `answer to "${String(i.title ?? i.meta?.q ?? '').slice(0, 80)}"`, text: i.body.trim() });
  for (const [d, v] of Object.entries(days)) { const n = v.note?.trim(); if (!n) continue; const h = hash(n); if (seen.notes[d] !== h) { out.push({ d, kind: 'day note', text: n }); notes[d] = h; } }
  out.sort((a, b) => a.d.localeCompare(b.d));
  return { out, mark: () => { try { localStorage.setItem(RKEY, JSON.stringify({ at: new Date().toISOString(), notes })); } catch { /* quota */ } } };
};
export const lastReadAt = () => readSeen().at;

const brief = (rows: TRow[], today: string) => {
  const arcs = rows.filter(r => r.kind === 'arc').sort((a, b) => a.ord - b.ord);
  return arcs.map(a => {
    const chs = rows.filter(r => r.kind === 'chapter' && r.parent === a.id).sort((x, y) => (x.a ?? '').localeCompare(y.a ?? ''));
    const recent = chs.filter(c => !c.b || c.b >= daysAgo(today, 60)).slice(-3);
    const ths = rows.filter(r => r.kind === 'thread' && r.parent === a.id && (!r.b || r.b >= daysAgo(today, 21)));
    const fmt = (r: TRow) => `  - [${r.id}] ${r.kind} "${r.name}" ${r.a ?? '?'} to ${r.b ?? 'now'}, weight ${r.w}, tone ${r.tone}`;
    return [`[${a.id}] arc "${a.name}"`, ...recent.map(fmt), ...ths.map(fmt)].join('\n');
  }).join('\n');
};
const daysAgo = (day: string, n: number) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10); };

const prompt = (rows: TRow[], text: { d: string; kind: string; text: string }[], today: string) => `You help one person keep a trail of their life. The trail has arcs (long life areas), chapters (named stretches inside an arc, weeks to months), threads (week-level things near the present), and spikes (single big moments). Each chapter or thread has a weight (1 light, 2 real, 3 consuming) and a tone (-1 draining, 0 mixed, 1 fueling).

Today is ${today}. The trail as it stands:
${brief(rows, today) || '(empty)'}

What they wrote since you last read (oldest first):
${text.map(t => `### ${t.d} (${t.kind})\n${t.text.slice(0, 2500)}`).join('\n\n')}

Suggest how the trail should change, only where the writing gives real reason. Prefer extending what exists over inventing new things. Name things the way they would, short and in their own spirit (2 to 5 words). Quotes must be their exact words, under 15 words.
Kinds:
- {"kind":"change","target":"<id>","w":1-3,"tone":-1|0|1,"why":"..."}  an open chapter or thread got lighter, heavier, or changed tone
- {"kind":"new","level":"chapter"|"thread"|"spike"|"arc","parent":"<arc id>","name":"...","a":"yyyy-mm-dd","w":1-3,"tone":-1|0|1,"quote":"...","why":"..."}  (for a new arc, parent is null and name is the arc)
- {"kind":"end","target":"<id>","b":"yyyy-mm-dd","why":"..."}  a chapter or thread is over
- {"kind":"question","text":"...","why":"..."}  one short question back to them when you are unsure of the read or something seems to need their attention; at most two
Each "why" is one short line pointing at what they wrote. Return only JSON: {"proposals":[...]}`;

const W = (p: any, rows: TRow[]) => {
  if (p.kind === 'new') return p.level === 'arc' ? 4 : p.level === 'chapter' ? 3 : p.level === 'spike' ? (p.w >= 2 ? 3 : 1) : 2;
  if (p.kind === 'end') return 2;
  if (p.kind === 'question') return 2;
  const t = rows.find(r => r.id === p.target); return t && Math.sign(t.tone) !== Math.sign(p.tone ?? t.tone) && Math.abs((p.tone ?? 0) - t.tone) >= 1 ? 3 : 1;
};

/** Read what is new and return the suggestions (not yet saved). Throws with a short reason when there is nothing to read or the call fails. */
export const readNow = async (rows: TRow[], days: AppState['days'], items: Item[], today: string): Promise<{ proposals: Proposal[]; mark: () => void; n: number }> => {
  const { out, mark } = unread(days, items);
  if (!out.length) throw new Error('Nothing new to read.');
  const raw = await generateText(prompt(rows, out.slice(-40), today), undefined, 'claude-sonnet-5-5');
  const m = raw.match(/\{[\s\S]*\}/); if (!m) throw new Error('The reader’s answer could not be read.');
  let list: any[] = []; try { list = JSON.parse(m[0]).proposals ?? []; } catch { throw new Error('The reader’s answer could not be read.'); }
  const run = newId('run'), now = new Date().toISOString(), ids = new Set(rows.map(r => r.id));
  const proposals: Proposal[] = list.filter(p => p && ['new', 'change', 'end', 'question'].includes(p.kind) && (p.kind === 'new' || p.kind === 'question' || ids.has(p.target)))
    .slice(0, 16).map(p => ({ id: newId('pr'), run, kind: p.kind, target: p.target ?? null, payload: p, weight: W(p, rows), why: String(p.why ?? '').slice(0, 200), status: 'open', created_at: now }));
  return { proposals, mark, n: out.length };
};

/** What accepting a suggestion does to the trail. Returns the rows to write. */
export const applyProposal = (p: Proposal, rows: TRow[], today: string): TRow[] => {
  const x = p.payload, t = p.target ? rows.find(r => r.id === p.target) : undefined;
  const clampW = (v: unknown, d = 1) => Math.max(1, Math.min(3, Number(v) || d)), clampT = (v: unknown) => Math.max(-1, Math.min(1, Math.round(Number(v) || 0)));
  if (p.kind === 'change' && t) return [{ ...t, w: clampW(x.w, t.w), tone: clampT(x.tone ?? t.tone), readings: [...(t.readings ?? []).filter(r => r.d !== today), { d: today, w: clampW(x.w, t.w), t: clampT(x.tone ?? t.tone) }] }];
  if (p.kind === 'end' && t) return [{ ...t, b: typeof x.b === 'string' ? x.b : today }];
  if (p.kind === 'new') {
    const lvl = x.level as TRow['kind'], a = typeof x.a === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.a) ? x.a : today, w = clampW(x.w), tone = clampT(x.tone);
    const b = typeof x.b === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.b) && x.b >= a ? x.b : null;   // a stretch that is already over
    const base = { name: String(x.name || 'Untitled').slice(0, 60), a, b: null, w, tone, readings: [] as TRow['readings'], quotes: x.quote ? [{ d: a, t: String(x.quote).slice(0, 140) }] : [], rem: false, ord: 0 };
    if (lvl === 'arc') {
      const id = newId('arc'), ord = Math.max(0, ...rows.filter(r => r.kind === 'arc').map(r => r.ord)) + 1;
      return [{ ...base, id, kind: 'arc', parent: null, short: base.name.split(/\s+/)[0], ord, a: null, quotes: [] }, { ...base, id: newId('ch'), kind: 'chapter', parent: id, name: base.name }];
    }
    const parent = rows.find(r => r.id === x.parent && r.kind === 'arc')?.id ?? null; if (!parent) return [];
    if (lvl === 'spike') return [{ ...base, id: newId('sp'), kind: 'spike', parent }];
    if (lvl === 'thread') return [{ ...base, id: newId('th'), kind: 'thread', parent, b, readings: b && b !== a ? [{ d: a, w, t: tone }, { d: b, w, t: tone }] : [{ d: a, w, t: tone }] }];
    return [{ ...base, id: newId('ch'), kind: 'chapter', parent, b }];
  }
  return [];
};
