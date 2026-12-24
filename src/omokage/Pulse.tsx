import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useApp } from '../store';
import { haptic } from './haptics';
import { ActionBar } from './Actions';
import { useSwipe } from './swipe';
import { Sheet } from './Sheet';
import { ghostFor, ghostLine } from './ghosts';
import { GhostBack } from './GhostBack';
import { CLOSE_MS, Sky, isNight, type Circle } from './sky';
import { dayNow, dstr, fromDstr, todayStr } from './skins';

const ASK: Record<string, string> = {
  driver: 'What drove your effort today?',
  frame: 'How did you move through the day?',
  ego: 'How steady was your sense of self?',
  outlook: 'How much did the day hold for you?',
  relational: 'How did you show up for people?',
  ram: 'How clear was your head?',
  gratitude: 'How did you see what you have?',
  boundary: 'How did you hold yourself and others?',
  responsibility: 'How did the weight sit on you?',
  agency: 'How did you meet what you couldn’t control?',
};
export const parse = (p: string) => {
  const m = p.replace(/^\d+\.\s*/, '').match(/^(.*?)\s*\((.*)\)\s*$/);
  return m ? { name: m[1], sub: m[2] } : { name: p.replace(/^\d+\.\s*/, ''), sub: '' };
};
const ROMAN = ['I', 'II', 'III', 'IV'];
export const pulseWord = (avg: number) => (avg >= 3.5 ? 'Radiant' : avg >= 3 ? 'Steady' : avg >= 2.4 ? 'Holding' : avg >= 1.8 ? 'Strained' : 'Heavy');

export const PulseFlow = ({ day, onClose }: { day?: string; onClose: () => void }) => {
  const { state, updateAnswers } = useApp();
  const today = day ?? todayStr();
  const qs = state.config.daily_questions, n = qs.length;
  const [ans, setAns] = useState<Record<string, number>>({ ...(state.days[today]?.answers ?? {}) });
  const firstOpen = qs.findIndex(q => !ans[q.id]);
  const [i, setI] = useState(firstOpen === -1 ? n : firstOpen);
  const [dir, setDir] = useState(1);
  const [night] = useState(() => isNight());                       // fixed while it is open, so it never flips mid-way
  const [hit, setHit] = useState<{ v: number; x: number; y: number; out: boolean } | null>(null);
  const [end, setEnd] = useState<Circle | null>(null);
  const [quick, setQuick] = useState(firstOpen === -1);            // opened on a finished pulse: no closing animation
  const root = useRef<HTMLDivElement>(null), back = useRef<HTMLCanvasElement>(null), front = useRef<HTMLCanvasElement>(null), viz = useRef<HTMLDivElement>(null);
  const sky = useRef<Sky | null>(null), timers = useRef<number[]>([]);
  const vals = qs.map(q => ans[q.id] ?? 0), done = i >= n;
  const first = useRef(vals);

  useLayoutEffect(() => {
    const s = new Sky(back.current!, front.current!, night, first.current); sky.current = s;
    return () => { s.stop(); sky.current = null; timers.current.forEach(clearTimeout); };
  }, [night]);
  useLayoutEffect(() => {
    const fit = () => {
      const r = root.current, v = viz.current; if (!r || !v) return;
      const a = r.getBoundingClientRect(), b = v.getBoundingClientRect(), box = { x: 0, y: b.top - a.top, w: b.width, h: b.height };
      if (!done) { sky.current?.layout(a.width, a.height, box, null); return; }
      const e = { cx: a.width / 2, cy: box.y + box.h / 2, R: Math.max(40, Math.min(a.width * .275, box.h / 2 - 26)) };
      sky.current?.layout(a.width, a.height, null, e);
      setEnd(o => (o && Math.abs(o.cy - e.cy) + Math.abs(o.R - e.R) + Math.abs(o.cx - e.cx) < .5 ? o : e));
    };
    fit();
    const ro = new ResizeObserver(fit); if (root.current) ro.observe(root.current); if (viz.current) ro.observe(viz.current);
    return () => ro.disconnect();
  }, [done, i]);
  useLayoutEffect(() => { if (done) sky.current?.close(quick); else sky.current?.reopen(); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (k: number) => { const t = Math.max(0, Math.min(n, k)); if (t === i) return; setDir(t > i ? 1 : -1); if (t < n) setQuick(false); setI(t); };
  const pick = (v: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (hit || done) return;
    const q = qs[i], next = { ...ans, [q.id]: v }, b = e.currentTarget.getBoundingClientRect(), a = root.current!.getBoundingClientRect();
    const x = e.clientX || b.left + b.width / 2, y = e.clientY || b.top + b.height / 2;
    setAns(next); haptic(8); updateAnswers(today, next);
    sky.current?.answer(i, qs.map(z => next[z.id] ?? 0), x - a.left, y - a.top);
    setHit({ v, x: x - b.left, y: y - b.top, out: false });
    timers.current = [window.setTimeout(() => setHit(h => h && { ...h, out: true }), 140), window.setTimeout(() => { setHit(null); setDir(1); setI(k => k + 1); }, 215)];
  };
  const step = (k: number) => { if (hit) return; haptic(6); go(i + k); };
  const swipe = useSwipe(() => { if (!done) step(1); }, () => step(-1));
  const q = qs[Math.min(i, n - 1)], { name, sub } = parse(q.prompt);
  return (
    <Sheet mode="present">
      <div ref={root} className={`sky ${night ? 'sky-night' : 'sky-day'}`} {...swipe}>
        <canvas ref={back} aria-hidden="true" />
        {done && end && <Overlay c={end} vals={vals} wait={quick ? 0 : CLOSE_MS} onEdit={go} />}
        <canvas ref={front} aria-hidden="true" />
        {done
          ? <Recap night={night} title={day && day !== todayStr() ? fromDstr(day).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'short' }) : night ? 'Tonight' : 'Today'} vals={vals} wait={quick ? 0 : CLOSE_MS} circle={viz} onBack={() => step(-1)} onClose={onClose} />
          : <>
            <div className="sky-top"><span /><span className="it" style={{ fontSize: 16 }}>{night ? 'Evening pulse' : 'Pulse'}</span><span>{i + 1} / {n}</span></div>
            <div ref={viz} style={{ flex: 1, minHeight: 96 }} />
            <div key={`q${i}`} className={`sky-q ${hit?.out ? 'out' : ''}`} style={{ ['--dir' as string]: dir }}>
              <span className="caps">{name}{sub && <> · {sub}</>}</span>
              <div className="serif" style={{ fontSize: 27, lineHeight: 1.2, letterSpacing: '-.01em' }}>{ASK[q.id] ?? name}</div>
            </div>
            <div key={`o${i}`} className={`sky-opts ${hit ? 'picked' : ''} ${hit?.out ? 'out' : ''}`} style={{ ['--dir' as string]: dir }}>
              {q.options.map((o, k) => (
                <button key={o.value} className={`opt ${hit?.v === o.value ? 'hit' : !hit && ans[q.id] === o.value ? 'was' : ''}`} onClick={e => pick(o.value, e)}
                  style={{ animationDelay: `${k * 24}ms`, ...(hit?.v === o.value ? { ['--x' as string]: `${hit.x}px`, ['--y' as string]: `${hit.y}px` } : {}) }}>
                  <span className="serif num">{ROMAN[o.value - 1] ?? o.value}</span>
                  <span className="serif" style={{ fontSize: 19 }}>{o.label}</span>
                  <span className="desc">{o.description}</span>
                </button>
              ))}
            </div>
            <ActionBar h={46} cancel="Close" onCancel={onClose}>
              <button className="chip press" onClick={() => step(-1)} disabled={i === 0} style={{ height: 46, flex: 1, fontSize: 15, opacity: i === 0 ? .35 : 1 }}>‹ Prev</button>
              <button className="chip on press" onClick={() => step(1)} style={{ height: 46, flex: 1, fontSize: 15 }}>{i === n - 1 ? 'Summary ›' : 'Next ›'}</button>
            </ActionBar>
          </>}
      </div>
    </Sheet>
  );
};

/** The seven days before today: each question's average, and the average of the evenings. */
const useWeek = () => {
  const { state } = useApp(), qs = state.config.daily_questions;
  const per = qs.map(() => [] as number[]); const avgs: number[] = [];
  for (let d = 1; d <= 7; d++) {
    const k = dayNow(); k.setDate(k.getDate() - d);
    const a = state.days[dstr(k)]?.answers; if (!a) continue;
    qs.forEach((q, j) => { if (a[q.id]) per[j].push(a[q.id]); });
    const v = Object.values(a); if (v.length) avgs.push(v.reduce((x, y) => x + y, 0) / v.length);
  }
  return { week: per.map(a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)), wavg: avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null };
};

/** On the disc, between the two canvases: the matched ghost, the week's dashed shape, and the ten names (tap one to change that answer). */
const Overlay = ({ c, vals, wait, onEdit }: { c: Circle; vals: number[]; wait: number; onEdit: (k: number) => void }) => {
  const { state } = useApp(), { week, wavg } = useWeek();
  const { cx, cy, R } = c, n = vals.length, W = cx * 2, ghost = ghostFor(vals);
  const at = (k: number, r: number): [number, number] => { const a = -Math.PI / 2 + 2 * Math.PI * k / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  return (
    <svg width="100%" height="100%" aria-label="Tonight's answers" style={{ animation: `enter .7s ${wait}ms both` }}>
      {ghost && <GhostBack m={ghost} cx={cx} cy={cy} R={R} a={.72} />}
      {wavg !== null && <polygon points={week.map((v, k) => at(k, R * v / 4).map(z => z.toFixed(1)).join(',')).join(' ')} fill="none" stroke="#5E6C96" strokeWidth="1" strokeDasharray="3 3" />}
      {state.config.daily_questions.map((q, k) => {
        const name = parse(q.prompt).name, cos = Math.cos(-Math.PI / 2 + 2 * Math.PI * k / n), mid = Math.abs(cos) < .2, w = name.length * 5.9;
        const [x0, y] = at(k, R * 1.05 + (mid ? 15 : 10)), x = mid ? x0 : cos > 0 ? Math.min(W - w - 4, x0) : Math.max(w + 4, x0);
        return <text key={q.id} x={x} y={y + 4} fontSize="11" textAnchor={mid ? 'middle' : cos > 0 ? 'start' : 'end'} fill="var(--ink2)" fontFamily="Inter, sans-serif" onClick={() => onEdit(k)} style={{ cursor: 'pointer' }}>{name}</text>;
      })}
    </svg>
  );
};

/** The number, counting up once the shape is whole. */
const Count = ({ to, wait }: { to: number; wait: number }) => {
  const [v, setV] = useState(wait ? 0 : to);
  useEffect(() => {
    if (!wait) { setV(to); return; }
    let f = 0; const t0 = performance.now() + wait;
    const run = (t: number) => { const p = Math.max(0, Math.min(1, (t - t0) / 750)); setV(to * (1 - (1 - p) ** 3)); if (p < 1) f = requestAnimationFrame(run); };
    f = requestAnimationFrame(run); return () => cancelAnimationFrame(f);
  }, [to, wait]);
  return <>{v.toFixed(1)}</>;
};

const Recap = ({ night, title, vals, wait, circle, onBack, onClose }: { night: boolean; title: string; vals: number[]; wait: number; circle: React.RefObject<HTMLDivElement | null>; onBack: () => void; onClose: () => void }) => {
  const { state } = useApp(), { wavg } = useWeek();
  const names = state.config.daily_questions.map(q => parse(q.prompt).name);
  const answered = vals.filter(Boolean), avg = answered.length ? answered.reduce((a, b) => a + b, 0) / answered.length : 0;
  const delta = wavg === null ? null : avg - wavg, ghost = ghostFor(vals);
  const max = Math.max(...vals), min = Math.min(...answered);
  const strongest = names.filter((_, k) => vals[k] === max && max > 0), gentlest = names.filter((_, k) => vals[k] === min && min < max);
  const later = { animation: `enter .6s ${wait}ms both` };
  return (
    <>
      <div className="sky-top"><button className="press" onClick={onBack} aria-label="Back to the questions" style={{ textAlign: 'left' }}>‹ Questions</button><span className="it" style={{ fontSize: 16 }}>{title}</span><span /></div>
      <div style={{ textAlign: 'center', marginTop: 10, ...later }}>
        <div className="serif" style={{ fontSize: 60, lineHeight: 1.05, fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}><Count to={avg} wait={wait} /></div>
        <div className="it" style={{ fontSize: 19, color: 'var(--cap)' }}>{pulseWord(avg)}</div>
        <div style={{ fontSize: 12.5, color: 'var(--ink2)', marginTop: 4 }}>{delta === null ? 'First pulse this week' : Math.abs(delta) < .1 ? 'Right in line with your week' : `${delta > 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)} ${delta > 0 ? 'above' : 'below'} your week`}{wavg !== null && ' - - -'}</div>
      </div>
      <div ref={circle} style={{ flex: 1, minHeight: 0, pointerEvents: 'none' }} />
      <div className="it" style={{ textAlign: 'center', fontSize: 14, color: 'var(--ink2)', lineHeight: 1.5, padding: '0 24px 14px', ...later }}>
        {strongest.length > 0 && <>Strongest: {strongest.join(', ')}.<br /></>}{gentlest.length > 0 && <>Gentlest: {gentlest.join(', ')}.</>}
        {ghost && <span style={{ display: 'block', fontSize: 12, marginTop: 6 }}>{ghostLine(ghost)}</span>}
      </div>
      <div style={{ padding: '0 18px calc(var(--bot) + 8px)' }}>
        <button className="ink-btn it press" onClick={onClose} style={{ width: '100%', height: 54, fontSize: 16 }}>{night ? 'Rest well' : 'Done'}</button>
      </div>
    </>
  );
};
