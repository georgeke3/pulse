// Present: the release valve. One big Dump (voice or text, any time, about any stretch), the pulse when it is a pulse day,
// and what you dumped lately. The old circles are one tap away for anyone who still wants to log that way.
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../store';
import { Mote } from './Art';
import { generateText } from '../claude';
import { isPulseDay } from './daily';
import { haptic } from './haptics';
import { imgsOf, srcOf, useItems } from './items';
import { ActionBar } from './Actions';
import { Sheet } from './Sheet';
import type { ImgRef } from './images';
import { Sym } from './Sym';
import { Typing } from './Typing';
import { useDayTodos } from './dayTodos';
import { TodayList } from './TodayList';
import { Habits } from './Habits';
import { DoneNoteBar, useDoneNote } from './doneNote';
import { useNavState } from './nav';
import { GOLD, INK, INK2, SKY, ago, dayNow, dstr, fromDstr, getCutoff, todayStr } from './skins';

type About = { from: string; to?: string };
const shiftDay = (n: number) => { const d = dayNow(); d.setDate(d.getDate() + n); return dstr(d); };
const aboutWords = (a: About) => {
  const t = todayStr();
  if (!a.to) return a.from === t ? 'now' : a.from === shiftDay(-1) ? 'yesterday' : fromDstr(a.from).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' });
  return a.from === shiftDay(-6) && a.to === t ? 'this week' : `${fromDstr(a.from).toLocaleDateString('en', { month: 'short', day: 'numeric' })} – ${fromDstr(a.to).toLocaleDateString('en', { month: 'short', day: 'numeric' })}`;
};

/** When a dump is about: now (default), yesterday, the past week, or any day you pick. */
const AboutPick = ({ v, set }: { v: About; set: (a: About) => void }) => {
  const t = todayStr(), opts: [string, About][] = [['now', { from: t }], ['yesterday', { from: shiftDay(-1) }], ['this week', { from: shiftDay(-6), to: t }]];
  const on = (a: About) => a.from === v.from && a.to === v.to;
  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', margin: '2px 0 6px' }}>
      <span style={{ fontSize: 12, color: INK2, marginRight: 2 }}>about</span>
      {opts.map(([n, a]) => <button key={n} className={`chip press ${on(a) ? 'on' : ''}`} onMouseDown={e => e.preventDefault()} onClick={() => { haptic(6); set(a); }} style={{ height: 30 }}>{n}</button>)}
      <label className={`chip press ${opts.some(([, a]) => on(a)) ? '' : 'on'}`} style={{ height: 30, position: 'relative', overflow: 'hidden' }}>
        {opts.some(([, a]) => on(a)) ? 'a day…' : aboutWords(v)}
        <input type="date" max={t} value={v.from} onChange={e => e.target.value && set({ from: e.target.value })} style={{ position: 'absolute', inset: 0, opacity: 0 }} aria-label="Pick a day" />
      </label>
    </div>
  );
};

/** The feed's day headings: "3 days ago" while that means something, then the date. */
const group = (at: string) => {
  const d = dstr(new Date(at)), w = ago(d);
  if (/^(today|yesterday|\d+ days ago)$/.test(w)) return w;
  return fromDstr(d).toLocaleDateString('en', { month: 'short', day: 'numeric', ...(d.slice(0, 4) === todayStr().slice(0, 4) ? {} : { year: 'numeric' }) });
};

const WHEN = /\b(last night|yesterday|this (week|weekend|morning)|past (few|couple|two|three) (days|weeks)|on (mon|tues|wednes|thurs|fri|satur|sun)day|(mon|tues|wednes|thurs|fri|satur|sun)day|the other day|all week|since|weekend)\b/i;
/** Ask the small model what day or span a dump is about, from the words and the moment it was written. */
const guessAbout = async (text: string): Promise<About | null> => {
  try {
    const now = new Date(), t = todayStr();
    const when = now.toLocaleString('en', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const raw = await generateText(`Someone wrote this note at ${when}; their day is ${t} (it rolls over in the early morning).\n\n<note>\n${text.slice(0, 1500)}\n</note>\n\nWhat day or span is it mostly about? "last night" means the night before ${t} unless it is clearly still that night. Reply with only JSON: {"from":"yyyy-mm-dd","to":"yyyy-mm-dd or null"}. If it is about today, from is ${t} and to is null.`);
    const m = raw.match(/\{[\s\S]*\}/); if (!m) return null;
    const j = JSON.parse(m[0]), ok = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && x <= t;
    if (!ok(j.from)) return null;
    return { from: j.from, to: ok(j.to) && j.to > j.from ? j.to : undefined };
  } catch { return null; }
};

export const Now = ({ onPulse, onCircles }: { onPulse: () => void; onCircles: () => void }) => {
  const { state } = useApp();
  const { items, add, update, remove } = useItems();
  const [edit, setEdit] = useNavState<string | 'new' | null>('present.dump', null);
  // the to-do list is the default; the key marks the other tab, since nav treats an unset key and `false` as the same
  const [sub, setSub] = useNavState<false | 'dump' | 'habits'>('present.sub', false, 'replace');
  const showToday = !sub, showDump = sub === 'dump';
  const todo = useDayTodos();
  const doneNote = useDoneNote(todo);
  const [about, setAbout] = useState<About>({ from: todayStr() });
  const [picked, setPicked] = useState(false);
  const [burst, setBurst] = useState({ k: 0, n: 0 });
  const today = todayStr(), td = state.days[today], nq = state.config.daily_questions.length, answered = Object.keys(td?.answers ?? {}).length;
  const pulseDue = isPulseDay(today) && answered < nq;
  const recent = useMemo(() => items.filter(i => i.kind === 'dump').sort((a, b) => b.at.localeCompare(a.at)), [items]);
  const [upTo, setUpTo] = useState(60);   // the feed goes back years: draw more as he scrolls
  const cur = edit && edit !== 'new' ? items.find(i => i.id === edit) : undefined;
  useEffect(() => { setPicked(false); if (edit === 'new') setAbout({ from: todayStr() }); else if (cur) setAbout({ from: cur.day, to: (cur.meta?.to as string) || undefined }); }, [edit]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (text: string, _tags: string[], imgs: ImgRef[]) => {
    const body = text.trim();
    const meta = { ...(cur?.meta ?? {}), to: about.to, images: imgs.length ? imgs : undefined };
    if (cur) { if (body) update(cur.id, { body, meta }); setEdit(null); return; }
    setEdit(null);
    if (!body && !imgs.length) return;
    const id = add({ kind: 'dump', body, day: about.from, meta });
    haptic(18); setBurst(b => ({ k: b.k + 1, n: Math.max(3, Math.min(16, 3 + Math.floor(body.split(/\s+/).filter(Boolean).length / 12))) }));  // more words, more wisps
    // left on "now" but written about another time ("last night", "this week", "on monday"): work out when it is about
    if (!picked && WHEN.test(body)) void guessAbout(body).then(g => { if (g && (g.from !== about.from || g.to)) update(id, { day: g.from, meta: { ...meta, to: g.to, aboutGuess: true } }); });
  };

  return (
    <div className="screen" style={{ paddingBottom: 8 }}>
      {pulseDue && (
        <button className="press" onClick={() => { haptic(8); onPulse(); }} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '6px 0 14px', textAlign: 'left' }}>
          <span style={{ width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'rgba(200,161,90,.14)', boxShadow: `inset 0 0 0 1px ${GOLD}55` }}><Sym n="sparkle" on s={20} /></span>
          <span style={{ flex: 1 }}><span className="it" style={{ fontSize: 20, display: 'block' }}>Pulse</span><span style={{ fontSize: 12.5, color: INK2 }}>{answered ? `${nq - answered} left` : `${nq} questions`}</span></span>
          <span style={{ color: INK2, fontSize: 18 }}>›</span>
        </button>
      )}

      <div style={{ display: 'flex', gap: 22, alignItems: 'baseline', padding: '0 0 8px' }}>
        {([[false, `Today${todo.open.length > 0 ? ` · ${todo.open.length}` : ''}`], ['habits', 'Habits'], ['dump', 'Dump']] as [typeof sub, string][]).map(([k, label]) => (
          <button key={label} className="it press" aria-pressed={sub === k} onClick={() => { haptic(4); setSub(k); }} style={{ fontSize: 18, color: sub === k ? INK : INK2, opacity: sub === k ? 1 : .7 }}>{label}</button>))}
      </div>

      <div className="scroll grow" onScroll={e => { const t = e.currentTarget; if (showDump && upTo < recent.length && t.scrollHeight - t.scrollTop - t.clientHeight < 900) setUpTo(k => k + 60); }} style={{ margin: '-14px -24px 0', padding: '14px 24px 28px', maskImage: 'linear-gradient(to bottom, transparent 0, #000 14px, #000 calc(100% - 64px), transparent)' }}>
        {showToday && <TodayList todo={todo} say={doneNote} />}
        {sub === 'habits' && <Habits />}
        {showDump && recent.length === 0 && <div className="it" style={{ fontSize: 17, color: INK2, padding: '28px 0' }}>Nothing dumped yet.</div>}
        {showDump && recent.slice(0, upTo).map((i, n) => {
          const when = group(i.at), prev = n > 0 ? group(recent[n - 1].at) : null, next = recent[n + 1] ? group(recent[n + 1].at) : null;
          const body = i.body.trim(), cut = body.search(/(?<=[.!?])\s|\n/), head = cut > 0 && cut <= 90 ? body.slice(0, cut) : body.length > 90 ? body.slice(0, body.lastIndexOf(' ', 90) > 20 ? body.lastIndexOf(' ', 90) : 90) : body;
          const rest = body.slice(head.length).trim();
          const about = (i.day !== dstr(new Date(Date.parse(i.at) - getCutoff() * 36e5)) || i.meta?.to) ? aboutWords({ from: i.day, to: i.meta?.to as string | undefined }) : '';
          const src = srcOf(i), clock = !src || i.meta?.src === 'arcs';
          return (
            <div key={i.id}>
              {when !== prev && <div style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: INK2, margin: n ? '14px 0 8px' : '0 0 8px' }}>{when}</div>}
              <button className="press" onClick={() => { haptic(6); setEdit(i.id); }} style={{ display: 'grid', gridTemplateColumns: '54px 14px 1fr', gap: '0 8px', width: '100%', textAlign: 'left', paddingBottom: 16, position: 'relative' }}>
                <span style={{ fontSize: 11.5, color: INK2, textAlign: 'right', paddingTop: 3 }}>{clock && new Date(i.at).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase()}{src && <span style={{ display: 'block', color: '#9A7A35' }}>{src}</span>}</span>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: GOLD, margin: '6px 0 0 2px', boxShadow: '0 0 0 4px rgba(200,161,90,.18)' }} />
                {next === when && <span aria-hidden="true" style={{ position: 'absolute', left: 68, top: 20, bottom: -2, width: 1, background: 'rgba(43,50,71,.12)' }} />}
                <span style={{ minWidth: 0 }}>
                  <span className="it" style={{ display: 'block', fontSize: 16, lineHeight: 1.35, fontWeight: 500, color: INK }}>{head || (imgsOf(i).length ? 'Photo' : '')}</span>
                  {rest && <span className="it" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: 14, lineHeight: 1.4, color: INK2, marginTop: 2 }}>{rest}</span>}
                  {(about || src && i.title) && <span style={{ display: 'block', fontSize: 11, color: INK2, marginTop: 3 }}>about {[src && i.title, about].filter(Boolean).join(' · ')}</span>}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '14px 0 6px' }}>
        <DoneNoteBar n={doneNote} />
        <button className="press" onClick={onCircles} style={{ position: 'absolute', left: 0, bottom: 10, fontSize: 13, color: INK2, padding: '8px 0', fontFamily: 'var(--serif)', fontStyle: 'italic' }}>circles</button>
        <button className="press" aria-label="Dump" onClick={() => { haptic(10); setEdit('new'); }}
          style={{ position: 'relative', width: 112, height: 112, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%, #fff 0%, #F4F1EA 60%, #EAE4D6 100%)', boxShadow: '0 0 0 1px rgba(43,50,71,.10), 0 14px 34px rgba(43,50,71,.14), inset 0 -6px 14px rgba(200,161,90,.16)', display: 'grid', placeItems: 'center' }}>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}><Sym n="wisp" on s={30} /><span className="it" style={{ fontSize: 17, color: INK }}>Dump</span></span>
          {burst.k > 0 && <svg key={burst.k} viewBox="0 0 200 200" style={{ position: 'absolute', left: -44, top: -80, width: 200, height: 200, pointerEvents: 'none', overflow: 'visible' }} aria-hidden="true">
            {Array.from({ length: burst.n }, (_, i) => { const x = 56 + (i * 47) % 96, y = 112 + (i * 29) % 40, sc = .34 + ((i * 13) % 5) * .08, c = [SKY, GOLD, INK][i % 3];
              return <g key={i} style={{ animation: `dumpfly 1.6s ${(i * .07).toFixed(2)}s cubic-bezier(.2,.7,.3,1) both`, transformOrigin: `${x}px ${y}px` }}><Mote x={x} y={y} s={sc} c={c} o={.9} /></g>; })}
          </svg>}
        </button>
        <button className="press" onClick={() => { haptic(6); onPulse(); }} style={{ position: 'absolute', right: 0, bottom: 10, fontSize: 13, color: '#B08A3A', padding: '8px 0', fontFamily: 'var(--serif)', fontStyle: 'italic' }}>pulse</button>
      </div>

      {edit && cur && srcOf(cur) && (
        <Sheet mode="present">
          <div className="caps" style={{ textAlign: 'center', padding: '12px 24px 0' }}>{[srcOf(cur), cur.title, fromDstr(cur.day).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })].filter(Boolean).join(' · ')}</div>
          <div className="scroll it" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '18px 24px 24px', fontSize: 18, lineHeight: 1.5, color: INK, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{cur.body}</div>
          <ActionBar cancel="Close" onCancel={() => setEdit(null)}>
            <span style={{ flex: 1 }} />
            <button className="press" onClick={() => { haptic(10); setEdit(null); update(cur.id, { meta: { ...cur.meta, off: 'me' } }); }} style={{ fontSize: 14, color: INK2, padding: '0 10px' }}>Hide</button>
          </ActionBar>
        </Sheet>
      )}
      {edit && !(cur && srcOf(cur)) && (
        <Typing mode="present" label={cur ? 'present · a dump' : 'present · dump'} prompt={cur ? 'Change anything.' : 'Whatever is on your mind.'} placeholder="Say it however it comes…"
          initialText={cur?.body ?? ''} initialImages={cur ? imgsOf(cur) : []} photos autoFocus={false}
          aside={<AboutPick v={about} set={a => { setPicked(true); setAbout(a); }} />}
          onCancel={() => setEdit(null)} onSave={save}
          onDelete={cur ? () => { remove(cur.id); setEdit(null); } : undefined} />
      )}
    </div>
  );
};
