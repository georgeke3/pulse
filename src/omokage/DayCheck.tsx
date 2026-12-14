import { useState } from 'react';
import { useApp } from '../store';
import { bandOf as balBand, computeBalance, tone } from './balanceMath';
import { haptic } from './haptics';
import { AiReview } from './AiReview';
import { inferDay, aiMark, logInference, readFelt, toEvent, writeFelt, type Felt } from './inferDay';
import { isStim } from './special';
import { useStimuli } from './stimuli';
import { EMBER, INK, INK2, SKY } from './skins';

const OPTS: { v: Felt; t: string }[] = [{ v: -1, t: 'lighter' }, { v: 0, t: 'about right' }, { v: 1, t: 'heavier' }];
const signed = (n: number) => `${n < 0 ? '−' : n > 0 ? '+' : ''}${Math.abs(Math.round(n))}`;

/** On a day's page: how that day's number feels (one tap), and, once the day is told, a way to fill in the missing entries from it. */
export const DayCheck = ({ day, flush }: { day: string; flush?: boolean }) => {
  const { state, addEvent, deleteEvent } = useApp();
  const stims = useStimuli();
  const sd = state.days[day], note = sd?.note?.trim() ?? '';
  const bal = sd?.events.length ? computeBalance(state.days, day).series.at(-1) : undefined;
  const [felt, setFelt] = useState<Felt | null>(() => readFelt(day));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [gid, setGid] = useState<string | null>(null);
  const [review, setReview] = useState<string | 'all' | null>(null);
  const aiCount = (sd?.events ?? []).filter(e => aiMark(e)).length;

  const tap = (v: Felt) => {
    if (!bal) return;
    haptic(8); setFelt(v); writeFelt(day, v, bal.bal);
    void logInference('felt', day, { v, bal: Math.round(bal.bal), band: balBand(bal.bal).id, load: Math.round(bal.load), rest: Math.round(bal.rest), assumedSleep: bal.assumed });
  };

  const run = async () => {
    if (busy) return;
    setBusy(true); setMsg(''); setGid(null);
    const t0 = Date.now();
    try {
      const pool = stims.active.filter(s => s.name.trim().toLowerCase() !== 'sleep');
      const r = await inferDay(state.days, day, pool);
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      r.events.forEach(s => addEvent(day, toEvent(state.days, day, s, id)));
      if (r.events.length) { setGid(id); setReview(id); }
      setMsg(r.events.length ? `Added ${r.events.length}` : 'Nothing more to add');
      haptic(12);
      void logInference('generate', day, {
        gid: id, model: 'api/claude default (Haiku)', ms: Date.now() - t0, ratings: r.ratings, targets: r.targets, mode: r.kept.length ? 'blend' : 'blank', note, kept: r.kept, dropped: r.dropped,
        suggested: r.events.map(s => ({ category: s.stim.name, type: s.stim.type, pct: s.pct, why: s.why, note: s.note, time: s.time, timeGuess: !!s.guessed })), examples: r.examples, raw: r.raw,
      });
    } catch (e) { setMsg((e as Error)?.message || 'That did not work.'); }
    finally { setBusy(false); }
  };

  const undo = () => {
    if (!gid) return;
    for (const e of state.days[day]?.events ?? []) if (isStim(e.type) && e.custom_data?.ai?.sid === gid) deleteEvent(day, e.id);
    void logInference('generate', day, { action: 'remove', gid });
    setGid(null); setMsg('Removed');
  };

  if (!bal?.logged && !note) return null;
  const col = bal ? { load: EMBER, rest: SKY, even: INK }[tone(bal.bal)] : INK;
  return (
    <div style={{ marginTop: flush ? 0 : 18 }}>
      {bal?.logged && (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <b className="serif" style={{ fontSize: 26, lineHeight: 1.1, color: col }}>{signed(bal.bal)}</b>
          <span className="it" style={{ fontSize: 14, color: INK2 }}>{balBand(bal.bal).label}</span>
          <span style={{ flex: 1 }} />
          {OPTS.map(o => (
            <button key={o.v} className="press" onClick={() => tap(o.v)} aria-pressed={felt === o.v} aria-label={`Feels ${o.t} than the number`}
              style={{ minHeight: 40, padding: '0 2px', fontSize: 13, color: felt === o.v ? INK : INK2, fontWeight: felt === o.v ? 600 : 400, borderBottom: `2px solid ${felt === o.v ? col : 'transparent'}` }}>{o.t}</button>
          ))}
        </div>
      )}
      {note && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6 }}>
          <button className="chip press" onClick={run} disabled={busy} style={{ height: 36, background: '#fff', boxShadow: '0 0 0 1px rgba(43,50,71,.14),0 6px 16px rgba(43,50,71,.08)' }}>
            <span className="it" style={{ fontSize: 14 }}>{busy ? 'Reading the day…' : 'Fill in the day'}</span>
          </button>
          {msg && <span className="it" style={{ fontSize: 13.5, color: INK2 }}>{msg}</span>}
          {aiCount > 0 && <button className="press" onClick={() => setReview('all')} style={{ fontSize: 13, color: INK2, textDecoration: 'underline', minHeight: 36 }}>Review {aiCount}</button>}
          {gid && <button className="press" onClick={undo} style={{ fontSize: 13, color: INK2, textDecoration: 'underline', minHeight: 36 }}>Remove these</button>}
        </div>
      )}
      {review && <AiReview day={day} gid={review === 'all' ? undefined : review} onClose={() => setReview(null)} />}
    </div>
  );
};
