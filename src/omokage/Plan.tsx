// The back-to-work plan as a live artifact: an item with meta.plan = 'back-to-work'. Its settings and ticks live in meta.ps and sync like any other item.
import type { CSSProperties, ReactNode } from 'react';
import { useItems, type Item } from './items';
import { CRIMSON, EMBER, INK, INK2, SKY } from './skins';

export type Sc = 'n' | 'r' | 'f' | 'p';
export interface PlanState { sc: Sc; wakes: number; len: number; wk: number; wl: number; end: number; lunch: number; pto: string[]; done: string[] }
export const DEFAULTS: PlanState = { sc: 'n', wakes: 3, len: 80, wk: 3, wl: 45, end: 17.5, lunch: 0, pto: [], done: [] };
export const planOf = (i: Item): PlanState => ({ ...DEFAULTS, ...((i.meta?.ps as Partial<PlanState> | undefined) ?? {}) });

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
/** Hours of work in a week: the 10am start to the stop time, less workouts and lunch, less each PTO day. */
export const weekHours = (p: PlanState) => {
  const days = 5 - p.pto.length, day = p.end - 10 - p.lunch / 60;
  return Math.max(0, days * day - Math.min(p.wk, days) * p.wl / 60);
};
export const sleepKat = (p: PlanState) => Math.max(0, 10 - p.wakes * p.len / 60);
export const sleepMe = (p: PlanState) => Math.max(0, 10 - p.len / 60);
const h1 = (n: number) => `${Math.round(n * 10) / 10}`;
export const planGist = (p: PlanState) => `${h1(weekHours(p))} h work · Kat ${h1(sleepKat(p))} h sleep`;

type St = 'keep' | 'shrink' | 'risk' | 'off';
const BLOCKS: { t: string; name: string; s: Record<Sc, St> }[] = [
  { t: '8:30', name: 'Morning feed', s: { n: 'keep', r: 'keep', f: 'keep', p: 'keep' } },
  { t: '9–10', name: 'Mila hour', s: { n: 'keep', r: 'keep', f: 'keep', p: 'keep' } },
  { t: '10–1', name: 'Deep work', s: { n: 'keep', r: 'shrink', f: 'risk', p: 'off' } },
  { t: '1–5:30', name: 'Meetings', s: { n: 'keep', r: 'shrink', f: 'risk', p: 'off' } },
  { t: '5:30', name: 'Slack', s: { n: 'keep', r: 'off', f: 'off', p: 'off' } },
  { t: '6–7', name: 'Mila hour', s: { n: 'keep', r: 'keep', f: 'keep', p: 'keep' } },
  { t: '7–8', name: 'Final feed', s: { n: 'keep', r: 'keep', f: 'keep', p: 'keep' } },
  { t: '8–10', name: 'Time with Kat', s: { n: 'keep', r: 'keep', f: 'keep', p: 'keep' } },
];
const SC: [Sc, string][] = [['n', 'Normal'], ['r', 'Rough night'], ['f', 'Flare-up'], ['p', 'PTO day']];
const RULES = ['Who takes which night wake', 'Kat back to bed in my 9–10', 'Bedtime by 9:45', 'PTO: Friday first, Monday if help', 'Survival nights: office cot'];
const PREP = ['Clear the office, set up the cot', 'Book Mondays with my parents', 'Agree the 5:30 meeting stop', 'Block 9–10 and 6–7 on the calendar', 'Run one dry week'];

const lab: CSSProperties = { fontSize: 9.5, letterSpacing: '.2em', textTransform: 'uppercase', color: INK2, fontWeight: 500, margin: '22px 0 9px' };
const row: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 8 };

const Step = ({ v, set, step, min, max, fmt }: { v: number; set: (n: number) => void; step: number; min: number; max: number; fmt?: (n: number) => string }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
    <button className="chip press" aria-label="Less" disabled={v <= min} onClick={() => set(Math.max(min, v - step))} style={{ width: 36, padding: 0, opacity: v <= min ? .35 : 1 }}>−</button>
    <span style={{ minWidth: 46, textAlign: 'center', fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>{fmt ? fmt(v) : v}</span>
    <button className="chip press" aria-label="More" disabled={v >= max} onClick={() => set(Math.min(max, v + step))} style={{ width: 36, padding: 0, opacity: v >= max ? .35 : 1 }}>+</button>
  </span>
);
const Line = ({ k, children }: { k: string; children: ReactNode }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 46, borderBottom: '1px solid rgba(43,50,71,.08)' }}>
    <span style={{ fontSize: 14, color: INK2 }}>{k}</span>{children}
  </div>
);

export const PlanBody = ({ item }: { item: Item }) => {
  const { update } = useItems(), p = planOf(item);
  const set = (patch: Partial<PlanState>) => update(item.id, { meta: { ...(item.meta ?? {}), ps: { ...p, ...patch } } });
  const wh = weekHours(p), ok = wh >= 35;
  const tick = (id: string) => set({ done: p.done.includes(id) ? p.done.filter(x => x !== id) : [...p.done, id] });
  const list = (pre: string, xs: string[]) => xs.map((x, k) => {
    const id = pre + k, on = p.done.includes(id);
    return <button key={id} className="press" aria-pressed={on} onClick={() => tick(id)} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 46, textAlign: 'left', borderBottom: '1px solid rgba(43,50,71,.08)' }}>
      <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: 6, flex: 'none', display: 'grid', placeItems: 'center', fontSize: 13, color: '#FBFAF7', background: on ? INK : 'transparent', boxShadow: on ? 'none' : 'inset 0 0 0 1.4px rgba(43,50,71,.35)' }}>{on ? '✓' : ''}</span>
      <span style={{ fontSize: 14.5, color: INK, opacity: on ? .45 : 1, textDecoration: on ? 'line-through' : 'none' }}>{x}</span>
    </button>;
  });
  return (
    <div>
      <div className="serif" style={{ fontSize: 26, lineHeight: 1.15, letterSpacing: '-.01em', color: INK }}>Back to work</div>
      <div style={{ ...row, marginTop: 14 }}>
        {SC.map(([k, n]) => <button key={k} className={`chip press${p.sc === k ? ' on' : ''}`} aria-pressed={p.sc === k} onClick={() => set({ sc: k })}>{n}</button>)}
      </div>

      <div style={lab}>A day</div>
      <div>
        {BLOCKS.map((b, k) => {
          const s = b.s[p.sc];
          return <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 44, borderBottom: '1px solid rgba(43,50,71,.08)', opacity: s === 'off' ? .38 : 1, transition: 'opacity .25s' }}>
            <span style={{ width: 52, flex: 'none', fontSize: 12, color: INK2, fontVariantNumeric: 'tabular-nums' }}>{b.t}</span>
            <span style={{ flex: 1, fontSize: 15, color: INK, textDecoration: s === 'off' ? 'line-through' : 'none' }}>{b.name}</span>
            {s === 'shrink' && <span style={{ fontSize: 11.5, color: EMBER }}>shorter</span>}
            {s === 'risk' && <span style={{ fontSize: 11.5, color: CRIMSON }}>at risk</span>}
          </div>;
        })}
      </div>

      <div style={lab}>Week</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
        {DAYS.map(d => {
          const on = p.pto.includes(d);
          return <button key={d} className="press" aria-pressed={on} aria-label={`${d} PTO`} onClick={() => set({ pto: on ? p.pto.filter(x => x !== d) : [...p.pto, d] })}
            style={{ height: 52, borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, background: on ? INK : 'rgba(255,255,255,.5)', color: on ? '#FBFAF7' : INK, boxShadow: on ? 'none' : 'inset 0 0 0 1px rgba(43,50,71,.18)' }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{d}</span><span style={{ fontSize: 10, opacity: .7 }}>{on ? 'PTO' : ' '}</span>
          </button>;
        })}
      </div>

      <div style={lab}>Hours</div>
      <div className="serif" style={{ fontSize: 40, lineHeight: 1, color: ok ? INK : CRIMSON }}>{h1(wh)}<span style={{ fontSize: 15, color: INK2 }}> of 35 h</span></div>
      <div aria-hidden="true" style={{ height: 6, borderRadius: 3, background: 'rgba(43,50,71,.1)', margin: '12px 0 6px', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${Math.min(100, wh / 35 * 100)}%`, background: ok ? SKY : CRIMSON, transition: 'width .3s' }} />
      </div>
      <Line k="Stop at"><span style={row}>{[17.5, 18].map(v => <button key={v} className={`chip press${p.end === v ? ' on' : ''}`} onClick={() => set({ end: v })}>{v === 17.5 ? '5:30' : '6:00'}</button>)}</span></Line>
      <Line k="Workouts a week"><Step v={p.wk} set={n => set({ wk: n })} step={1} min={0} max={5} /></Line>
      <Line k="Workout length"><span style={row}>{[30, 45, 60].map(v => <button key={v} className={`chip press${p.wl === v ? ' on' : ''}`} onClick={() => set({ wl: v })}>{v}m</button>)}</span></Line>
      <Line k="Lunch"><span style={row}>{[0, 30, 60].map(v => <button key={v} className={`chip press${p.lunch === v ? ' on' : ''}`} onClick={() => set({ lunch: v })}>{v ? `${v}m` : 'none'}</button>)}</span></Line>

      <div style={lab}>Sleep, 10pm–8am</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {([['Kat', sleepKat(p)], ['Me', sleepMe(p)]] as const).map(([n, v]) => (
          <div key={n} style={{ borderRadius: 16, padding: '12px 14px', background: 'rgba(255,255,255,.55)', boxShadow: 'inset 0 0 0 1px rgba(43,50,71,.12)' }}>
            <div className="serif" style={{ fontSize: 30, lineHeight: 1, color: INK }}>{h1(v)}<span style={{ fontSize: 13, color: INK2 }}> h</span></div>
            <div style={{ fontSize: 12, color: INK2, marginTop: 6 }}>{n}</div>
          </div>
        ))}
      </div>
      <Line k="Night wakes"><Step v={p.wakes} set={n => set({ wakes: n })} step={1} min={0} max={6} /></Line>
      <Line k="Minutes each"><Step v={p.len} set={n => set({ len: n })} step={5} min={30} max={120} /></Line>

      <div style={lab}>Agree with Kat</div>
      <div>{list('r', RULES)}</div>
      <div style={lab}>Before Jan 4</div>
      <div>{list('p', PREP)}</div>
    </div>
  );
};
