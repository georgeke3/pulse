import { useEffect, useState } from 'react';
import { keepScroll } from './scrollKeep';
import { useApp } from '../store';
import type { Event } from '../types';
import { TabMark } from "./Sym";
import { Art, evOrder, evStart } from './Instances';
import { srcOf, useItems } from './items';
import { loadOf, sideTotal, heat } from './load';
import { isStim } from './special';
import { parse, pulseWord } from './Pulse';
import { PulseShape, balRgb } from './PulseShape';
import { ghostFor, ghostLine } from './ghosts';
import { computeBalance } from './balanceMath';
import { dstr } from './skins';
import { useAnswers } from './qa';
import { DayCheck } from './DayCheck';
import { aiState } from './inferDay';
const clip = (n: number): React.CSSProperties => ({ display: '-webkit-box', WebkitLineClamp: n, WebkitBoxOrient: 'vertical', overflow: 'hidden' });
import { fmtMin, fromDstr, DREAM, EMBER, GOLD, INK, INK2, ROSE, SKY, type Mode, todayStr } from './skins';

const Meter = ({ label, pct, color }: { label: string; pct: number; color: string }) => (
  <div style={{ flex: 1, minWidth: 0 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <span className="caps">{label}</span><b className="serif" style={{ fontSize: 22, color }}>{pct}%</b>
    </div>
    <div style={{ height: 6, borderRadius: 3, background: 'rgba(43,50,71,.08)', marginTop: 6, overflow: 'hidden' }}>
      <i style={{ display: 'block', height: '100%', width: `${Math.min(100, pct)}%`, background: color, borderRadius: 3 }} />
    </div>
  </div>
);
const Line = ({ e, t, sub, onOpen }: { e: Event; t: string; sub?: string; onOpen?: () => void }) => (
  <button className="press" onClick={onOpen} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid rgba(43,50,71,.08)', width: '100%', textAlign: 'left' }}>
    <Art e={e} s={34} />
    <span style={{ flex: 1, minWidth: 0 }}>
      <span className="it" style={{ display: 'block', fontSize: 15.5, lineHeight: 1.35, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{t}</span>
      {sub && <span style={{ display: 'block', fontSize: 12.5, color: INK2, marginTop: 1, overflowWrap: 'anywhere' }}>{sub}</span>}
    </span>
    {onOpen && <span style={{ color: INK2 }}>›</span>}
  </button>
);
const Empty = ({ t }: { t: string }) => <div className="it mute" style={{ fontSize: 14.5, padding: '10px 0' }}>{t}</div>;
const Sec = ({ t, id, more, children }: { t: string; id?: string; more?: { label: string; act: () => void }; children: React.ReactNode }) => (
  <section id={id ? `sec-${id}` : undefined} style={{ marginTop: 22, scrollMarginTop: 8 }}>
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
      <span className="caps">{t}</span>
      {more && <button className="press" onClick={more.act} style={{ fontSize: 12, color: INK2, padding: '2px 0 2px 10px' }}>{more.label} ›</button>}
    </div>
    {children}
  </section>
);

/** The whole day on one page, with a way out to each tab. Nested inside Home (Back, not Close). */
export const DayFull = ({ day, go, onPulse, focus }: { day: string; go: (m: Mode, patch?: Record<string, unknown>) => void; onPulse: (day?: string) => void; focus?: string | null }) => {
  const { state } = useApp();
  const [open, setOpen] = useState<'wins' | 'grateful' | 'sleep' | 'pulse' | null>(null);
  const { items } = useItems();
  const at: Record<string, unknown> = day !== todayStr() ? { 'present.pday': day } : {};
  const see = (e: Event) => go('present', { ...at, 'present.detail': e.id });
  useEffect(() => { if (focus) requestAnimationFrame(() => document.getElementById(`sec-${focus}`)?.scrollIntoView({ block: 'start' })); }, [focus]);
  const answers = useAnswers();
  const sd = state.days[day], d = fromDstr(day);
  const events = [...(sd?.events ?? [])].sort((a, b) => (evOrder(a) ?? 1e4) - (evOrder(b) ?? 1e4));
  const stim = events.filter(e => isStim(e.type)), wins = events.filter(e => e.type === 'win'), thanks = events.filter(e => e.type === 'gratitude'), slept = events.find(e => e.type === 'sleep');
  const vals = Object.values(sd?.answers ?? {}), avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const qs = state.config.daily_questions, qv = qs.map(q => sd?.answers?.[q.id] ?? 0), names = qs.map(q => parse(q.prompt).name);
  const wk = qs.map(() => [] as number[]);
  for (let i = 1; i <= 7; i++) { const k = fromDstr(day); k.setDate(k.getDate() - i); const a = state.days[dstr(k)]?.answers; if (a) qs.forEach((q, j) => { if (a[q.id]) wk[j].push(a[q.id]); }); }
  const wkVals = wk.some(a => a.length) ? wk.map(a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)) : null;
  const bal = sd?.events.length ? computeBalance(state.days, day).series.at(-1) : undefined;
  const hi = Math.max(...qv), lo = Math.min(...qv.filter(Boolean));
  const strong = names.filter((_, k) => qv[k] === hi && hi > 0), gentle = names.filter((_, k) => qv[k] === lo && lo < hi);
  const note = sd?.note?.trim() ?? '', ans = answers.filter(a => a.day === day);
  const fut = items.filter(i => i.kind === 'future' && i.board !== '__trash' && i.day === day);
  const dumps = items.filter(i => i.kind === 'dump' && i.body.trim() && (i.day === day || (i.meta?.to && i.day <= day && day <= String(i.meta.to)))).sort((a, b) => a.at.localeCompare(b.at));
  const empty = !dumps.length && !stim.length && !wins.length && !thanks.length && !slept && !note && !ans.length && !fut.length && avg === null;
  return (
    <div className="screen" style={{ paddingBottom: 12, touchAction: 'pan-y' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 4 }}>
        <span className="caps">{d.toLocaleDateString('en', { year: 'numeric' })}</span>
      </div>
      <div ref={keepScroll(`dayfull:${day}`)} className="scroll grow" style={{ margin: '0 -24px', padding: '0 24px 12px', WebkitMaskImage: 'linear-gradient(to bottom, #000 calc(100% - 28px), transparent 100%)', maskImage: 'linear-gradient(to bottom, #000 calc(100% - 28px), transparent 100%)' }}>
        <div className="serif" style={{ fontSize: 40, lineHeight: 1.05, letterSpacing: '-.01em' }}>{d.toLocaleDateString('en', { weekday: 'long' })}</div>
        <div className="it" style={{ fontSize: 18, color: INK2, marginTop: 2 }}>{d.toLocaleDateString('en', { day: 'numeric', month: 'long' })}</div>

        <div style={{ display: 'flex', gap: 22, marginTop: 22 }}>
          <Meter label="load" pct={sideTotal(events, 'training')} color={EMBER} />
          <Meter label="rest" pct={sideTotal(events, 'recovery')} color={SKY} />
        </div>
        <DayCheck day={day} />
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          {([
            { k: 'wins', v: String(wins.length), l: wins.length === 1 ? 'win' : 'wins', c: GOLD, on: true },
            { k: 'grateful', v: String(thanks.length), l: 'grateful', c: ROSE, on: true },
            { k: 'sleep', v: `${loadOf(slept ?? ({} as Event)) ?? 0}%`, l: 'slept in', c: DREAM, on: !!slept },
            { k: 'pulse', v: avg !== null ? avg.toFixed(1) : '', l: avg !== null ? pulseWord(avg).toLowerCase() : '', c: INK, on: avg !== null },
          ] as const).filter(t => t.on).map(t => (
            <button key={t.k} className="press" onClick={() => setOpen(o => (o === t.k ? null : t.k))} aria-expanded={open === t.k} aria-label={`${t.v} ${t.l}`}
              style={{ flex: 1, minWidth: 0, textAlign: 'left', padding: '6px 0 8px', borderBottom: `2px solid ${open === t.k ? t.c : 'transparent'}`, opacity: t.k !== 'pulse' && t.v.replace('%', '') === '0' ? .55 : 1 }}>
              <b className="serif" style={{ display: 'block', fontSize: 26, lineHeight: 1.1, color: t.c, whiteSpace: 'nowrap' }}>{t.v}</b>
              <span style={{ display: 'block', fontSize: 11.5, color: INK2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.l}</span>
            </button>
          ))}
        </div>
        {open && (
          <div key={open} style={{ marginTop: 6, animation: 'enter .25s both' }}>
            {open === 'wins' && (wins.length ? wins.map(e => <Line key={e.id} e={e} t={e.category} sub={e.notes?.trim()} onOpen={() => see(e)} />) : <Empty t="No wins logged this day." />)}
            {open === 'grateful' && (thanks.length ? thanks.map(e => <Line key={e.id} e={e} t={e.notes?.trim() || e.category} onOpen={() => see(e)} />) : <Empty t="Nothing grateful logged this day." />)}
            {open === 'sleep' && slept && <Line e={slept} onOpen={() => see(slept)} t={`Slept in ${loadOf(slept) ?? 0}%`} sub={`quality ${Math.round(slept.objectiveIntensity)}${slept.notes?.trim() ? ` · ${slept.notes.trim()}` : ''}`} />}
            {open === 'pulse' && avg !== null && (<>
              {qs.map((q, k) => (
                <div key={q.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderBottom: '1px solid rgba(43,50,71,.08)' }}>
                  <span className="it" style={{ flex: 1, fontSize: 15 }}>{names[k]}</span>
                  <span style={{ display: 'flex', gap: 3 }}>{[1, 2, 3, 4].map(n => <i key={n} style={{ width: 14, height: 5, borderRadius: 3, background: n <= qv[k] ? GOLD : 'rgba(43,50,71,.10)' }} />)}</span>
                </div>
              ))}
              <button className="press" onClick={() => onPulse(day)} style={{ fontSize: 13, color: INK2, padding: '10px 0' }}>Open this evening’s pulse ›</button>
            </>)}
          </div>
        )}

        {avg !== null && (
          <Sec t="the pulse">
            <button className="press" onClick={() => onPulse(day)} aria-label="Open this evening's pulse" style={{ display: 'block', width: '100%', textAlign: 'left' }}>
              <PulseShape vals={qv} names={names} against={wkVals} rgb={balRgb(bal?.logged ? bal.bal : undefined)} ghost={ghostFor(qv)} />
              <div className="it" style={{ fontSize: 13.5, color: INK2, textAlign: 'center', marginTop: 2, lineHeight: 1.4 }}>
                {strong.length > 0 && <>Strongest: {strong.slice(0, 3).join(', ')}.</>}{gentle.length > 0 && <> Gentlest: {gentle.slice(0, 3).join(', ')}.</>}{wkVals && <span style={{ display: 'block', fontSize: 11, marginTop: 2 }}>dashed line · the week before</span>}{ghostFor(qv) && <span style={{ display: 'block', fontSize: 11, marginTop: 2 }}>{ghostLine(ghostFor(qv)!)}</span>}
              </div>
            </button>
          </Sec>
        )}

        {stim.length > 0 && (
          <Sec t="the day" id="logged" more={{ label: 'whole day in Present', act: () => go('present', at) }}>
            {stim.map(e => (
              <button key={e.id} className="todo press" onClick={() => see(e)} style={{ height: 54 }}>
                <Art e={e} s={36} />
                <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                  <span className="serif" style={{ fontSize: 16, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.category}{e.notes?.trim() && <span className="it" style={{ fontSize: 13, color: INK2 }}> · {e.notes.trim()}</span>}</span>
                  <span style={{ fontSize: 11.5, color: INK2 }}>{evStart(e) != null ? fmtMin(evStart(e)!, true) : 'no time'}{loadOf(e) != null ? ` · ${loadOf(e)}%` : ''} · intensity {Math.round(e.objectiveIntensity)}{aiState(e) === 'suggested' ? ' · suggested' : ''}</span>
                </span>
                <i style={{ width: 9, height: 9, borderRadius: 5, flex: 'none', background: heat(e.type === 'recovery' ? 'recovery' : 'training', e.objectiveIntensity || 1) }} />
              </button>
            ))}
          </Sec>
        )}
        {thanks.some(t => t.notes?.trim()) && (
          <Sec t="grateful for">
            {thanks.filter(t => t.notes?.trim()).map(t => <div key={t.id} className="it" style={{ fontSize: 15.5, lineHeight: 1.5, color: '#3A4156', marginBottom: 6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{t.notes}</div>)}
          </Sec>
        )}
        {note && <Sec t="the day, told"><div className="it" style={{ fontSize: 16, lineHeight: 1.55, color: '#3A4156', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{note}</div></Sec>}
        {dumps.length > 0 && <Sec t="dumped">{dumps.map((i, n) => (
          <div key={i.id} style={{ padding: n ? '12px 0 0' : 0, marginTop: n ? 12 : 0, borderTop: n ? '1px solid rgba(43,50,71,.08)' : 0 }}>
            {srcOf(i) && <span style={{ display: 'block', fontSize: 11.5, color: '#9A7A35', marginBottom: 2 }}>{[srcOf(i), i.title].filter(Boolean).join(' · ')}</span>}
            <div className="it" style={{ fontSize: 16, lineHeight: 1.55, color: '#3A4156', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{i.body.trim()}</div>
          </div>))}</Sec>}
        {ans.length > 0 && (
          <Sec t="asked & answered" id="answers" more={{ label: 'all in Past', act: () => go('past') }}>
            {ans.map(a => (
              <button key={a.id} className="irow press" onClick={() => go('past', { 'past.w': { q: a.question || 'Free writing', existing: a } })}>
                <TabMark m="past" />
                <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                  <span className="it" style={{ display: 'block', fontSize: 14.5, ...clip(1) }}>{a.question || 'Free writing'}</span>
                  <span style={{ display: 'block', fontSize: 12.5, color: INK2, ...clip(1) }}>{a.body}</span>
                </span>
                <span style={{ color: INK2 }}>›</span>
              </button>
            ))}
          </Sec>
        )}
        {fut.length > 0 && (
          <Sec t="set aside for later" id="pins" more={{ label: 'all in Future', act: () => go('future') }}>
            {fut.map(i => (
              <button key={i.id} className="irow press" onClick={() => go('future', { 'future.board': i.board || 'Inbox', 'future.focus': i.id })}>
                <TabMark m="future" />
                <span style={{ flex: 1, minWidth: 0, textAlign: 'left', fontSize: 13.5, ...clip(2) }}>{i.body || 'Photo'}</span>
                <span style={{ color: INK2 }}>›</span>
              </button>
            ))}
          </Sec>
        )}
        {empty && <div className="it mute" style={{ fontSize: 15, marginTop: 24 }}>A quiet day in the record.</div>}

      </div>
    </div>
  );
};
