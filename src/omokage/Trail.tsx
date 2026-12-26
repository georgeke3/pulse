// Home: the trail. Arcs are rows of wind-blown ribbons, time runs left to right, now sits near the right edge with the future
// (dated Future items, destinations) past it. Thickness is weight, colour is tone. Pinch or tap the level word to move between
// arcs, chapters and threads; rows go to the arcs active in view, heaviest on top, gliding as you scroll.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../store';
import { useItems } from './items';
import { haptic } from './haptics';
import { useThreads, type TRow } from './threads';
import { arcLvl, build, chLvl, dn, ds, fmtD, ss, thLvl, type Model } from './trailModel';
import { TrailSheet, type Pick } from './TrailSheet';
import { INK2, todayStr } from './skins';
import { entryNow, useNavState } from './nav';

/** Where the trail was looking, kept per history step: going back lands on the same stretch at the same zoom. */
const camAt = new WeakMap<object, { cen: number; ppd: number }>();

const E = [208, 122, 85], G = [156, 160, 174], S = [111, 143, 181];
const col = (t: number, a: number) => { const k = Math.max(-1, Math.min(1, t)), A = k < 0 ? E : S, f = Math.abs(k); return `rgba(${G.map((v, j) => Math.round(v + (A[j] - v) * f)).join(',')},${a})`; };
const RM = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const LEVELS = ['arcs', 'chapters', 'threads'];
const PKEY = 'omk_trail_pulse';
const AX = 28;   // the date strip along the top: months pass by, the year stays at the left until the next one pushes it out

/** Renders its children into the header's right side on Home (the header sits above the page, so this is what can be tapped). */
export const HdrSlot = ({ children }: { children: ReactNode }) => {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => { setEl(document.getElementById('omk-hdr')); }, []);
  return el ? createPortal(children, el) : null;
};

export const Trail = ({ onDays, onFly, onDay }: { onDays: () => void; onFly: () => void; onDay: (d: string) => void }) => {
  const { state } = useApp();
  const { items } = useItems();
  const { live } = useThreads();
  const today = todayStr();
  const dated = useMemo(() => items.filter(i => i.kind === 'future' && i.board !== '__trash' && typeof i.meta?.when === 'string')
    .map(i => ({ id: i.id, d: i.meta!.when as string, n: (i.title || i.body || 'Plan').split('\n')[0].slice(0, 60) })), [items]);
  const model = useMemo(() => build(live, today, dated), [live, today, dated]);
  // days with something written, for the soft blanks where nothing was
  const written = useMemo(() => {
    const s = new Set<number>();
    for (const [d, v] of Object.entries(state.days)) if (v.note?.trim() || v.events.length || Object.keys(v.answers ?? {}).length) s.add(dn(d));
    for (const i of items) if (i.kind !== 'future') s.add(dn(i.day));
    return s;
  }, [state.days, items]);
  const pulse = useMemo(() => {
    const m = new Map<number, number>();
    for (const [d, v] of Object.entries(state.days)) { const xs = Object.values(v.answers ?? {}).filter(x => x > 0); if (xs.length) m.set(dn(d), xs.reduce((a, b) => a + b, 0) / xs.length); }
    return m;
  }, [state.days]);

  const cv = useRef<HTMLCanvasElement>(null);
  const data = useRef({ model, written, pulse });
  data.current = { model, written, pulse };
  const [lvl, setLvl] = useState(1);
  const [pulseOn, setPulseOn] = useState(() => { try { return localStorage.getItem(PKEY) !== '0'; } catch { return true; } });
  const pulseRef = useRef(pulseOn); pulseRef.current = pulseOn;
  const [pick, setPick] = useNavState<Pick | null>('home.pick', null, 'replace');   // part of the view, so back reopens the sheet you left from
  const api = useRef<{ cycle: () => void; fly: (a: number, b: number) => void; today: () => void } | null>(null);
  const [away, setAway] = useState(false);

  useEffect(() => {
    const c = cv.current!, g = c.getContext('2d')!;
    let W = 0, H = 0, ppd = 4.6, cen = 0, vel = 0, tsec = 0, raf = 0, last = performance.now();
    let anim: { t0: number; ms: number; p0: number; p1: number; c0: number; c1: number } | null = null;
    const M = () => data.current.model;
    const resize = () => { const r = c.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1); W = r.width; H = r.height; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(c);
    const X = (d: number) => W * .5 + (d - cen) * ppd, Xi = (s: number) => cen + (s - W * .5) / ppd;
    const fitNow = (p = ppd) => M().now - (W * .5 - W * .22) / p;
    cen = fitNow();
    const minP = () => W / Math.max(60, M().now + 40 - M().first), maxP = 46;
    const clampCen = () => { const half = W * .5 / ppd, far = Math.max(M().now + 60, ...M().dests.map(o => o.d + 30)); cen = Math.max(M().first - half * .6, Math.min(far - half * .4, cen)); };
    { const was = camAt.get(entryNow()); if (was) { ppd = Math.max(minP(), Math.min(maxP, was.ppd)); cen = was.cen; clampCen(); } }
    const mixA = () => ss(1.4, 2.4, ppd), mixT = () => ss(7, 11, ppd);
    const level = () => (ppd < 1.9 ? 0 : ppd < 9 ? 1 : 2);
    let shownLvl = 1;
    const syncLvl = () => { const l = level(); if (l !== shownLvl) { shownLvl = l; setLvl(l); } };
    const animTo = (c1: number, p1: number, ms = 560) => { anim = { t0: performance.now(), ms, p0: ppd, p1, c0: cen, c1 }; };
    let pm: Map<number, number> | null = null, pa: [number, number][] = [];
    let topPad = AX; const botPad = () => (pulseRef.current ? 66 : 30);

    // rows: only arcs active in view, heaviest on top, gliding
    let LT: number[] = [], LH: number[] = [], LA: number[] = [], rank: string[] = [], init = false;
    const lanes = () => {
      const A = M().arcs, n0 = A.length;
      const freeN = M().dests.filter(o => (o.arc < 0) && X(o.d) > -10 && X(o.d) < W + 10).length;
      topPad = AX + (freeN ? 36 : 2);
      if (LT.length !== n0) { LT = A.map(() => 0); LH = A.map(() => 0); LA = A.map(() => 0); init = false; }
      const lo = Xi(0), hi = Xi(W), mA = mixA();
      const score = A.map((a, i) => { let s = 0; for (let k = 0; k <= 30; k++) { const d = lo + (hi - lo) * k / 30; s += Math.max(arcLvl(a, d)[0] * (1 - mA), chLvl(a, d)[0] * mA, arcLvl(a, d)[0] > .3 ? .3 : 0); } const sp = M().spikes.some(o => o.arc === i && o.d > lo && o.d < hi); return s + (sp ? 2.1 : 0); });   // a moment on its own is enough for a row
      const on = score.map(s => s > 2);
      const prev = new Map(rank.map((id, k) => [id, k]));
      const order = A.map((_, i) => i).filter(i => on[i]).sort((x, y) => {
        const bx = prev.has(A[x].id) ? 1 + .15 * (rank.length - prev.get(A[x].id)!) / Math.max(1, rank.length) : 1;
        const by = prev.has(A[y].id) ? 1 + .15 * (rank.length - prev.get(A[y].id)!) / Math.max(1, rank.length) : 1;
        return score[y] * by - score[x] * bx;
      });
      rank = order.map(i => A[i].id);
      const n = Math.max(1, order.length), h = Math.min(104, (H - topPad - botPad()) / n), f = init ? .16 : 1; init = true;
      const ty = A.map(() => -1); order.forEach((i, k) => { ty[i] = topPad + k * h; });
      A.forEach((_, i) => { const on1 = ty[i] >= 0; if (on1) LT[i] += (ty[i] - LT[i]) * f; LH[i] += ((on1 ? h : 0) - LH[i]) * f; LA[i] += ((on1 ? 1 : 0) - LA[i]) * f; });
    };
    const cross = (i: number, d: number) => { const h = Math.max(LH[i], 1), sway = RM ? 0 : Math.sin(d * .085 + i * 1.3 + tsec * .7); return { c: LT[i] + h * .66 + sway * h * .04, u: h * .075 }; };

    type Pt = { s: number; d: number; w: number; t: number; c: number; u: number };
    type Hit = { i: number; pts?: Pt[]; kind: string; th?: number; X?: number; Y?: number; id?: string };
    let hits: Hit[] = [];
    const ribbon = (i: number, fn: (d: number) => [number, number], alpha: number, uScale: number, offs = 0) => {
      const s0 = -30, s1 = W + 30, pts: Pt[] = [];
      for (let s = s0; s <= s1; s += 2.5) { const d = Xi(s), [w, t] = fn(d), x = cross(i, d); pts.push({ s, d, w, t, c: x.c + offs, u: x.u * uScale }); }
      if (pts.every(p => p.w < .03)) return pts;
      const ga = g.createLinearGradient(s0, 0, s1, 0), gh = g.createLinearGradient(s0, 0, s1, 0);
      pts.forEach((p, k) => { if (k % 2) return; const f = (p.s - s0) / (s1 - s0), soft = Math.min(1, p.w / .9); ga.addColorStop(f, col(p.t, .34 * alpha * soft)); gh.addColorStop(f, col(p.t, .62 * alpha * soft)); });
      const wob = (p: Pt) => (RM ? 0 : Math.sin(p.d * .6 + i * 3 + tsec * 1.1) * .35);
      g.beginPath(); pts.forEach((p, j) => { const y = p.c - p.w * p.u * (1 + wob(p) * .25); j ? g.lineTo(p.s, y) : g.moveTo(p.s, y); });
      for (let j = pts.length - 1; j >= 0; j--) { const p = pts[j]; g.lineTo(p.s, p.c + p.w * p.u * (1 - wob(p) * .25)); }
      g.closePath(); g.fillStyle = ga; g.fill();
      [[.13, .31, 0], [.19, .07, 2.1], [.09, .23, 4.2], [.27, .11, 1.3]].forEach(([f1, f2, ph], h) => {
        g.beginPath(); pts.forEach((p, j) => { const k = Math.sin(p.d * f1 + ph + i + (RM ? 0 : tsec * .45)) * .7 + Math.sin(p.d * f2 + ph * 2 + (RM ? 0 : tsec * .3)) * .35, y = p.c + p.w * p.u * k * .9; j ? g.lineTo(p.s, y) : g.moveTo(p.s, y); });
        g.strokeStyle = gh; g.lineWidth = h === 0 ? 1.25 : .7; g.stroke();
      });
      return pts;
    };
    // a wisp: a bright head with a curling tail that fades, drifting up from a big moment
    const wisp = (x: number, y: number, t: number, ph: number, sz: number) => {
      const N = 9;
      for (let k = N; k >= 0; k--) {
        const f = k / N, sw = RM ? 0 : 1, px = x + Math.sin(tsec * 1.7 + ph + f * 3.2) * sz * 1.1 * f * sw - f * sz * 1.8, py = y + f * sz * 3.2 + Math.cos(tsec * 1.3 + ph + f * 2.4) * sz * .5 * f * sw;
        g.beginPath(); g.arc(px, py, Math.max(.5, sz * .55 * (1 - f * .85)), 0, 7); g.fillStyle = col(t, .8 * (1 - f)); g.fill();
      }
      const gr = g.createRadialGradient(x, y, 0, x, y, sz * 2.2); gr.addColorStop(0, col(t, .5)); gr.addColorStop(1, col(t, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, sz * 2.2, 0, 7); g.fill();
      g.beginPath(); g.arc(x, y, sz * .6, 0, 7); g.fillStyle = col(t, .95); g.fill();
    };

    const draw = () => {
      const m = M(), { written, pulse } = data.current, A = m.arcs;
      g.clearRect(0, 0, W, H); hits = []; lanes();
      const mA = mixA(), mT = mixT(), lv = level(), bot = H - botPad();
      // future mist
      { const sn = X(m.now), gr = g.createLinearGradient(sn, 0, W, 0); gr.addColorStop(0, 'rgba(213,222,234,0)'); gr.addColorStop(.25, 'rgba(213,222,234,.45)'); gr.addColorStop(1, 'rgba(213,222,234,.75)'); g.fillStyle = gr; g.fillRect(sn, 0, Math.max(0, W - sn), H); }
      // soft blanks where nothing was written for two weeks or more, sepia before the first word
      { const lo = Math.floor(Xi(0)) - 1, hi = Math.min(m.now, Math.ceil(Xi(W)) + 1); let run = -1; const firstW = written.size ? Math.min(...written) : m.now;
        const blank = (a: number, b: number, pre: boolean) => { const xa = X(a), xb = X(b); if (xb - xa < 4) return; const gg = g.createLinearGradient(xa, 0, xb, 0);
          const c0 = pre ? '240,230,210' : '253,253,251', al = pre ? .42 : .6; gg.addColorStop(0, `rgba(${c0},0)`); gg.addColorStop(Math.min(.3, 60 / (xb - xa)), `rgba(${c0},${al})`); gg.addColorStop(Math.max(.7, 1 - 60 / (xb - xa)), `rgba(${c0},${al})`); gg.addColorStop(1, `rgba(${c0},${pre ? al : 0})`); g.fillStyle = gg; g.fillRect(xa, topPad, xb - xa, bot - topPad + 8); };
        if (lo < firstW) blank(Math.max(lo, m.first - 60), firstW, true);
        for (let d = Math.max(lo, firstW); d <= hi; d++) { if (!written.has(d)) { if (run < 0) run = d; } else { if (run >= 0 && d - run >= 14) blank(run, d, false); run = -1; } }
        if (run >= 0 && hi - run >= 14) blank(run, hi, false);
      }
      // date strip: month grid and names, with the year always showing
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      { const base = 19, yf = '500 17px Lora, Georgia, serif', mf = '500 12px Inter, system-ui';
        const yOf = (d: number) => +ds(d).slice(0, 4), y0 = yOf(Math.floor(Xi(16)));
        g.font = yf; const yw = g.measureText('2024').width, next = X(dn(`${y0 + 1}-01-01`)) + 5;
        const yx = Math.min(16, next - yw - 12), clear = yx + yw + 10;
        const years: [number, number][] = [[y0, yx]];
        const d0 = new Date(Date.UTC(2020, 0, 1) + Math.floor(Xi(-60)) * 864e5); let y = d0.getUTCFullYear(), mo = d0.getUTCMonth();
        for (let k = 0; k < 400; k++) { const d = dn(`${y}-${String(mo + 1).padStart(2, '0')}-01`), s = X(d); if (s > W + 60) break;
          if (ppd * 30 >= 36 || mo % 3 === 0) {
            g.strokeStyle = mo === 0 ? 'rgba(43,50,71,.2)' : 'rgba(43,50,71,.07)'; g.lineWidth = 1; g.beginPath(); g.moveTo(s, mo === 0 ? 4 : AX); g.lineTo(s, bot + 6); g.stroke();
            if (mo === 0) { if (y > y0) years.push([y, s + 5]); }
            else if (lv < 2 && s + 5 > clear) { g.font = mf; g.fillStyle = INK2; g.fillText(new Date(Date.UTC(y, mo, 1)).toLocaleDateString('en', { month: 'short', timeZone: 'UTC' }), s + 5, base); }
          }
          if (++mo > 11) { mo = 0; y++; } }
        if (lv === 2) { g.font = mf; g.fillStyle = INK2; for (let d = Math.ceil(Xi(0) / 7) * 7 + 3; X(d) < W; d += 7) { const t = fmtD(d), x = X(d) - g.measureText(t).width / 2, x1 = x + g.measureText(t).width; if (x > clear && !years.some(([, q], j) => j > 0 && x1 > q - 8 && x < q + yw + 10)) g.fillText(t, x, base); } }
        g.font = yf; g.fillStyle = '#2B3247'; years.forEach(([n, x]) => g.fillText(String(n), x, base));
      }
      // ribbons
      A.forEach((a, i) => {
        if (LA[i] < .02) return; g.globalAlpha = LA[i];
        // the arc continues faintly while quiet
        g.beginPath(); for (let s = Math.max(X(a.start), -10); s <= Math.min(X(a.end), W + 10); s += 6) { const y = cross(i, Xi(s)).c; s === Math.max(X(a.start), -10) ? g.moveTo(s, y) : g.lineTo(s, y); }
        g.strokeStyle = 'rgba(43,50,71,.13)'; g.lineWidth = .7; g.stroke();
        const TS = a.ths.length ? Math.min(...a.ths.map(t => t.p[0].d)) : Infinity;
        const fn = (d: number): [number, number] => { const x = arcLvl(a, d), y = chLvl(a, d), k = 1 - mT * (a.ths.length ? ss(TS - 3, TS, d) : 0); return [(x[0] * (1 - mA) + y[0] * mA) * k, x[1] * (1 - mA) + y[1] * mA]; };
        hits.push({ i, pts: ribbon(i, fn, 1, 1), kind: 'arc' });
        if (mT > .02) a.ths.forEach((T, k) => { const n = a.ths.length, off = (k - (n - 1) / 2) * LH[i] * .17 * mT; hits.push({ i, pts: ribbon(i, d => thLvl(T, d, m.now), mT, .62, off), kind: 'th', th: k }); });
        g.globalAlpha = 1;
      });
      // labels: arc name (strongest), chapter names (muted italic), thread names (smallest)
      g.textBaseline = 'alphabetic';
      A.forEach((a, i) => {
        if (LA[i] < .05) return; g.globalAlpha = LA[i];
        const y = LT[i] + 17, nm = lv === 0 ? a.name : a.short;
        g.font = '500 15px Lora, Georgia, serif'; g.fillStyle = '#2B3247'; g.textAlign = 'left'; g.fillText(nm, 16, y);
        const aw = 16 + g.measureText(nm).width + 12, th = lv === 2 && mT > .5;
        const list = th ? a.ths.map(T => ({ a: T.p[0].d, b: T.row.b ? dn(T.row.b) : m.now, n: T.n })) : mA > .5 ? a.chs : [];
        g.font = th ? '500 10.5px Inter, system-ui' : 'italic 12.5px Lora, Georgia, serif'; g.fillStyle = th ? '#5F7FA6' : '#9A7650'; let edge = aw;
        list.forEach(cc => { const xa = X(cc.a), xb = X(cc.b), tw = g.measureText(cc.n).width; if (xb < aw || xa > W - 8) return; let x = Math.max(xa, edge); if (x + tw > Math.min(W - 6, xb + 30)) x = Math.min(W - 6, xb + 30) - tw; if (x < edge) return; g.fillText(cc.n, x, y); edge = x + tw + 12; });
        g.globalAlpha = 1;
      });
      // spikes: wisps for big moments, small rings for small ones
      m.spikes.forEach((o, k) => {
        const s = X(o.d); if (s < -20 || s > W + 20 || (LA[o.arc] ?? 0) < .5) return; const Y = cross(o.arc, o.d).c;
        if (o.w < 2) { g.beginPath(); g.arc(s, Y, 3.2, 0, 7); g.strokeStyle = col(o.t, .9); g.lineWidth = 1.4; g.stroke(); hits.push({ i: o.arc, kind: 'spike', X: s, Y, id: o.id }); return; }
        g.beginPath(); g.arc(s, Y, 4, 0, 7); g.fillStyle = col(o.t, .9); g.fill(); g.beginPath(); g.arc(s, Y, 9, 0, 7); g.strokeStyle = col(o.t, .35); g.lineWidth = 1; g.stroke();
        const ph = k * 1.7, cyc = (tsec * 6 + k * 9) % 40, lift = RM ? 14 : 14 + cyc;
        g.globalAlpha = RM ? 1 : 1 - cyc / 48; wisp(s + Math.sin(tsec * .8 + ph) * 6, Y - lift, o.t, ph, 3.4); g.globalAlpha = 1;
        hits.push({ i: o.arc, kind: 'spike', X: s, Y, id: o.id });
      });
      // destinations ahead: crimson pennants on their arc's row, or on one slim band at the top (the band never grows with the count)
      { let edge = 4;
        [...m.dests].sort((x, y) => x.d - y.d).forEach(o => {
          const s = X(o.d); if (s < -10 || s > W + 10) return; const own = o.arc >= 0 && (LA[o.arc] ?? 0) > .5;
          const Y = own ? cross(o.arc, o.d).c : AX + 24;
          g.strokeStyle = '#A8323E'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(s, Y + 8); g.lineTo(s, Y - 16); g.stroke(); g.fillStyle = '#A8323E'; g.beginPath(); g.moveTo(s, Y - 16); g.lineTo(s + 12, Y - 11.5); g.lineTo(s, Y - 7); g.fill();
          if (own) { const sa = X(m.now); g.setLineDash([3, 4]); g.strokeStyle = col(-1, .45); g.beginPath(); g.moveTo(sa, cross(o.arc, m.now).c); g.lineTo(s, Y); g.stroke(); g.setLineDash([]); }
          else {
            g.font = 'italic 12px Lora, Georgia, serif'; g.fillStyle = '#8E2A35'; g.textAlign = 'left';
            for (const t of [`${o.n} · ${fmtD(o.d)}`, fmtD(o.d)]) { const tw = g.measureText(t).width, x0 = s - 8 - tw; if (x0 >= edge) { g.fillText(t, x0, Y - 6); break; } }
            edge = Math.max(edge, s + 16);
          }
          hits.push({ i: o.arc, kind: 'dest', X: s, Y: Y - 10, id: o.id });
        }); }
      // now
      { const s = X(m.now); g.strokeStyle = 'rgba(200,161,90,.8)'; g.setLineDash([2, 4]); g.lineWidth = 1; g.beginPath(); g.moveTo(s, topPad); g.lineTo(s, bot + 8); g.stroke(); g.setLineDash([]); }
      // pulse: a faint gold line of the evening answers
      if (pulseRef.current) {
        // a filled band: taller is a better evening, the dashed line is the middle of the scale
        const top = bot + 10, base = bot + 38, yv = (v: number) => base - Math.max(0, Math.min(1, (v - 1) / 3)) * (base - top);
        g.fillStyle = 'rgba(200,161,90,.06)'; g.fillRect(0, top, W, base - top);
        g.setLineDash([2, 4]); g.strokeStyle = 'rgba(176,138,58,.35)'; g.lineWidth = .8; g.beginPath(); g.moveTo(0, yv(2.5)); g.lineTo(W, yv(2.5)); g.stroke(); g.setLineDash([]);
        // one vertex per logged day at its exact x, so the line holds still while you scroll (sampling per pixel made it shimmer)
        if (pm !== pulse) { pm = pulse; pa = [...pulse.entries()].sort((x, y) => x[0] - y[0]); }
        const lo = Xi(-20) - 1, hi = Xi(W + 20) + 1, runs: [number, number][][] = []; let cur: [number, number][] = [], prev = -9;
        for (const [d, v] of pa) { if (d < lo) { prev = d; continue; } if (d > hi) break; if (d - prev > 3 && cur.length) { runs.push(cur); cur = []; } cur.push([X(d), yv(v)]); prev = d; }
        if (cur.length) runs.push(cur);
        const trace = (r: [number, number][]) => { g.moveTo(r[0][0], r[0][1]); for (let k = 1; k < r.length - 1; k++) g.quadraticCurveTo(r[k][0], r[k][1], (r[k][0] + r[k + 1][0]) / 2, (r[k][1] + r[k + 1][1]) / 2); if (r.length > 1) g.lineTo(r.at(-1)![0], r.at(-1)![1]); };
        for (const r of runs) {
          if (r.length === 1) { g.beginPath(); g.arc(r[0][0], r[0][1], 2.4, 0, 7); g.fillStyle = 'rgba(176,138,58,.85)'; g.fill(); continue; }
          g.beginPath(); trace(r); g.lineTo(r.at(-1)![0], base); g.lineTo(r[0][0], base); g.closePath(); g.fillStyle = 'rgba(200,161,90,.22)'; g.fill();
          g.beginPath(); trace(r); g.strokeStyle = 'rgba(176,138,58,.85)'; g.lineWidth = 1.3; g.lineJoin = 'round'; g.stroke();
          if (ppd > 7) r.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fillStyle = 'rgba(176,138,58,.9)'; g.fill(); });
        }
        g.font = 'italic 10.5px Lora, Georgia, serif'; g.fillStyle = 'rgba(176,138,58,.9)'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillText('high', 4, top + 9); g.fillText('low', 4, base - 2);
      }
    };
    let awayNow = false;
    const frame = (t: number) => {
      const dt = Math.min(.05, (t - last) / 1000); last = t; tsec += dt;
      if (anim) { const k = Math.min(1, (t - anim.t0) / anim.ms), e = 1 - Math.pow(1 - k, 3); ppd = anim.p0 + (anim.p1 - anim.p0) * e; cen = anim.c0 + (anim.c1 - anim.c0) * e; if (k >= 1) anim = null; syncLvl(); }
      else if (Math.abs(vel) > .02 && !drag) { cen -= vel * dt * 60 / ppd; vel *= Math.pow(.92, dt * 60); clampCen(); }
      if (W > 0) { draw(); syncLvl(); camAt.set(entryNow(), { cen, ppd }); const nx = X(M().now), aw = nx < W * .55 || nx > W * .97; if (aw !== awayNow) { awayNow = aw; setAway(aw); } }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // gestures: one finger pans time (with a fling), two pinch the zoom, tap opens, double-tap zooms in
    const ptr = new Map<number, PointerEvent>(); let drag = false, pinch: { d0: number; p0: number; m: number } | null = null, down: { x: number; y: number; t: number; a: number; c: number; lt: number; la: number } | null = null, lastTap = 0;
    const lx = (e: PointerEvent) => e.clientX - c.getBoundingClientRect().left, ly = (e: PointerEvent) => e.clientY - c.getBoundingClientRect().top;
    const onDown = (e: PointerEvent) => {
      c.setPointerCapture(e.pointerId); ptr.set(e.pointerId, e); vel = 0; anim = null;
      if (ptr.size === 1) { drag = true; const a = lx(e), t = performance.now(); down = { x: e.clientX, y: e.clientY, t, a, c: cen, lt: t, la: a }; }
      if (ptr.size === 2) { const [p, q] = [...ptr.values()]; pinch = { d0: Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY), p0: ppd, m: Xi((lx(p) + lx(q)) / 2) }; drag = false; }
    };
    const onMove = (e: PointerEvent) => {
      if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, e);
      if (pinch && ptr.size === 2) { const [p, q] = [...ptr.values()], dd = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); ppd = Math.max(minP(), Math.min(maxP, pinch.p0 * dd / pinch.d0)); cen = pinch.m - ((lx(p) + lx(q)) / 2 - W * .5) / ppd; clampCen(); syncLvl(); return; }
      if (drag && down) { const a = lx(e); cen = down.c - (a - down.a) / ppd; clampCen(); const t = performance.now(); if (t > down.lt) { vel = (a - down.la) / ((t - down.lt) / 16.7); down.lt = t; down.la = a; } }
    };
    const onUp = (e: PointerEvent) => {
      ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null;
      if (drag && down && ptr.size === 0) {
        drag = false; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
        if (moved < 8 && dt < 350) {
          vel = 0; const t = performance.now(), x = lx(e), y = ly(e);
          if (t - lastTap < 300) { lastTap = 0; const d = Xi(x), p1 = Math.min(maxP, ppd * 2.4); animTo(d - (x - W * .5) / p1, p1); haptic(6); }
          else { lastTap = t; setTimeout(() => { if (lastTap === t) tap(x, y); }, 260); }
        }
        if (performance.now() - down.lt > 80) vel = 0;
      }
      if (ptr.size === 0) drag = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault(); anim = null;
      if (e.ctrlKey || e.metaKey) { const x = e.clientX - c.getBoundingClientRect().left, d = Xi(x); ppd = Math.max(minP(), Math.min(maxP, ppd * Math.exp(-e.deltaY * .01))); cen = d - (x - W * .5) / ppd; }
      else cen += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / ppd;
      clampCen(); syncLvl();
    };
    const tap = (x: number, y: number) => {
      const m = M();
      for (const h of hits) if ((h.kind === 'spike' || h.kind === 'dest') && Math.hypot(h.X! - x, h.Y! - y) < 18) {
        haptic(8);
        if (h.kind === 'spike') { const o = m.spikes.find(q => q.id === h.id); return setPick({ kind: 'row', id: h.id!, day: o ? ds(o.d) : undefined }); }
        const o = m.dests.find(q => q.id === h.id); if (!o) return;
        return setPick(o.item ? { kind: 'item', id: o.item } : { kind: 'row', id: o.id });
      }
      let best: { h: Hit; p: Pt; sc: number } | null = null;
      for (const h of hits) { if (!h.pts) continue; const p = h.pts.reduce((a, b) => (Math.abs(b.s - x) < Math.abs(a.s - x) ? b : a), h.pts[0]); if (Math.abs(p.s - x) > 6) continue; const dist = Math.abs(p.c - y) - p.w * p.u, sc = dist - (h.kind === 'th' ? 4 : 0); if (p.w > .05 && dist < 16 && (!best || sc < best.sc)) best = { h, p, sc }; }
      const arcAt = () => m.arcs.findIndex((_, i) => LA[i] > .5 && y >= LT[i] && y < LT[i] + LH[i]);
      if (!best) { const i = arcAt(); if (i >= 0) { haptic(8); setPick({ kind: 'row', id: m.arcs[i].id, day: ds(Xi(x)) }); } return; }
      const a = m.arcs[best.h.i]; haptic(8);
      if (best.h.kind === 'th') return setPick({ kind: 'row', id: a.ths[best.h.th!].id, day: ds(best.p.d) });
      if (level() === 0) return setPick({ kind: 'row', id: a.id, day: ds(best.p.d) });
      const ch = a.chs.find(q => best!.p.d >= q.a - 2 && best!.p.d <= q.b + 2);
      setPick({ kind: 'row', id: ch ? ch.id : a.id, day: ds(best.p.d) });
    };
    c.addEventListener('pointerdown', onDown); c.addEventListener('pointermove', onMove); c.addEventListener('pointerup', onUp); c.addEventListener('pointercancel', onUp); c.addEventListener('wheel', onWheel, { passive: false });
    api.current = {
      cycle: () => { const l = (level() + 1) % 3, m = M(); if (l === 0) { const p1 = Math.max(minP(), W / (m.now + 30 - Math.max(m.first, m.now - 400))); animTo(m.now + 30 - W * .5 / p1, p1, 650); } else { const p1 = l === 1 ? 4.6 : 16; animTo(m.now - (W * .5 - W * (l === 2 ? .25 : .22)) / p1, p1, 650); } haptic(6); },
      today: () => { animTo(fitNow(), ppd, 600); haptic(6); },
      fly: (a, b) => { const p1 = Math.max(2.2, Math.min(maxP, W * .7 / (b - a + 6))); animTo((a + b) / 2, p1, 700); },
    };
    return () => { cancelAnimationFrame(raf); ro.disconnect(); c.removeEventListener('pointerdown', onDown); c.removeEventListener('pointermove', onMove); c.removeEventListener('pointerup', onUp); c.removeEventListener('pointercancel', onUp); c.removeEventListener('wheel', onWheel); };
  }, []);

  const togglePulse = () => { haptic(6); setPulseOn(v => { try { localStorage.setItem(PKEY, v ? '0' : '1'); } catch { /* private */ } return !v; }); };
  const btn: React.CSSProperties = { fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 13, color: INK2, padding: '8px 0', minHeight: 36 };
  return (
    <div style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <HdrSlot>
        <button className="press" style={btn} onClick={() => api.current?.cycle()}>{LEVELS[lvl]}</button>
        <button className="press" style={{ ...btn, color: '#B08A3A', opacity: pulseOn ? 1 : .4 }} onClick={togglePulse} aria-pressed={pulseOn}>pulse</button>
        <button className="press" style={btn} onClick={() => { haptic(6); onFly(); }}>fly</button>
        <button className="press" style={btn} onClick={() => { haptic(6); onDays(); }}>days</button>
      </HdrSlot>
      <canvas ref={cv} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', display: 'block' }} />
      {away && <button className="press" onClick={() => api.current?.today()} style={{ position: 'absolute', right: 14, bottom: pulseOn ? 82 : 44, height: 36, padding: '0 16px', borderRadius: 18, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 14, color: '#2B3247', background: 'rgba(255,255,255,.94)', boxShadow: '0 0 0 1px rgba(200,161,90,.5), 0 6px 16px rgba(43,50,71,.12)', zIndex: 2 }}>today</button>}
      {pick && <TrailSheet pick={pick} model={model} onClose={() => setPick(null)} onPick={setPick} onFly={(a, b) => { setPick(null); api.current?.fly(a, b); }} onDay={onDay} />}
    </div>
  );
};
export type { TRow, Model };
