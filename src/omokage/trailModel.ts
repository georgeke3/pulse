// Turns omokage_threads rows into what the trail draws: per arc, a weight and tone for any day at three levels
// (arc = a blurred envelope of its chapters, chapter, thread), plus spikes and destinations. Pure; no React.
import type { TRow } from './threads';

const E0 = Date.UTC(2020, 0, 1);
/** yyyy-mm-dd -> whole days since 2020-01-01 (UTC, so no daylight-saving drift) */
export const dn = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - E0) / 864e5); };
export const ds = (n: number) => new Date(E0 + Math.round(n) * 864e5).toISOString().slice(0, 10);
export const fmtD = (n: number, year = false) => new Date(E0 + Math.round(n) * 864e5).toLocaleDateString('en', { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
export const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface Ch { id: string; a: number; b: number; open: boolean; w: number; t: number; n: string; rem: boolean; row: TRow }
export interface Th { id: string; n: string; p: { d: number; w: number; t: number }[]; row: TRow }
export interface Arc { id: string; name: string; short: string; row: TRow; chs: Ch[]; ths: Th[]; start: number; end: number; env: Float32Array; tenv: Float32Array; e0: number }
export interface Spike { id: string; d: number; arc: number; t: number; w: number; n: string; row: TRow }
export interface Dest { id: string; d: number; arc: number; n: string; row?: TRow; item?: string }
export interface Model { arcs: Arc[]; spikes: Spike[]; dests: Dest[]; now: number; first: number }

export const chEnv = (c: { a: number; b: number }, d: number) => ss(c.a - 3.5, c.a + 3, d) * (1 - ss(c.b - 3, c.b + 3.5, d));

export const build = (rows: TRow[], today: string, dated: { id: string; d: string; n: string }[]): Model => {
  const now = dn(today);
  const live = rows.filter(r => !r.voided_at);
  const arcRows = live.filter(r => r.kind === 'arc').sort((x, y) => x.ord - y.ord);
  const arcs: Arc[] = arcRows.map(r => {
    const chs = live.filter(c => c.kind === 'chapter' && c.parent === r.id && c.a).map(c => ({ id: c.id, a: dn(c.a!), b: c.b ? Math.min(dn(c.b), now) : now, open: !c.b, w: c.w, t: c.tone, n: c.name, rem: c.rem, row: c }))
      .sort((x, y) => x.a - y.a);
    const chIds = new Set(chs.map(c => c.id));
    const ths = live.filter(t => t.kind === 'thread' && (t.parent === r.id || chIds.has(t.parent ?? ''))).map(t => ({ id: t.id, n: t.name, row: t,
      p: (t.readings ?? []).map(x => ({ d: dn(x.d), w: x.w, t: x.t })).sort((x, y) => x.d - y.d) })).filter(t => t.p.length);
    const start = Math.min(...chs.map(c => c.a), ...ths.map(t => t.p[0].d), r.a ? dn(r.a) : now);
    const end = r.b ? dn(r.b) : now;
    // arc envelope: the chapters, blurred over about three weeks, never below a faint floor while the arc is alive
    const e0 = start - 30, n = Math.max(1, now - e0 + 31), raw = new Float32Array(n), tw = new Float32Array(n);
    for (let i = 0; i < n; i++) { const d = e0 + i; let w = 0, t = 0; for (const c of chs) { const e = chEnv(c, d) * c.w; if (e > w) { w = e; t = c.t; } } raw[i] = w; tw[i] = t * w; }
    const env = new Float32Array(n), tenv = new Float32Array(n), R = 12;
    for (let i = 0; i < n; i++) {
      let s = 0, st = 0, k = 0; for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) { s += raw[j]; st += tw[j]; k++; }
      const d = e0 + i, alive = d >= start && d <= end ? .45 * ss(start - 4, start + 4, d) * (1 - ss(end - 4, end + 4, d)) : 0;
      env[i] = Math.max(s / k, alive); tenv[i] = s > 0 ? st / s : 0;
    }
    return { id: r.id, name: r.name, short: r.short || r.name.split(/\s+/)[0], row: r, chs, ths, start, end, env, tenv, e0 };
  });
  const idx = new Map(arcs.map((a, i) => [a.id, i]));
  const spikes = live.filter(r => r.kind === 'spike' && r.a && idx.has(r.parent ?? '')).map(r => ({ id: r.id, d: dn(r.a!), arc: idx.get(r.parent!)!, t: r.tone, w: r.w, n: r.name, row: r }));
  const dests: Dest[] = [
    ...live.filter(r => r.kind === 'dest' && r.a).map(r => ({ id: r.id, d: dn(r.a!), arc: idx.get(r.parent ?? '') ?? -1, n: r.name, row: r })),
    ...dated.map(x => ({ id: x.id, d: dn(x.d), arc: -1, n: x.n, item: x.id })),
  ];
  const first = Math.min(now - 30, ...arcs.map(a => a.start), ...spikes.map(s => s.d));   // a lone old moment can be scrolled to as well
  return { arcs, spikes, dests, now, first };
};

export const arcLvl = (A: Arc, d: number): [number, number] => { const i = Math.round(d - A.e0); if (i < 0 || i >= A.env.length) return [0, 0]; return [A.env[i], A.tenv[i]]; };
export const chLvl = (A: Arc, d: number): [number, number] => { let w = 0, t = 0, best = 0; for (const c of A.chs) { const e = chEnv(c, d); if (e > 0) { w = Math.max(w, c.w * e); if (e > best) { best = e; t = c.t; } } } return [w, t]; };
export const thLvl = (T: Th, d: number, now: number): [number, number] => {
  const p = T.p, last = p.at(-1)!, end = T.row.b ? Math.min(dn(T.row.b), now) : Math.max(last.d, now);
  if (d < p[0].d - .8 || d > end + .8) return [0, 0];
  if (d < p[0].d) return [p[0].w * (1 - (p[0].d - d) / .8), p[0].t];
  if (d >= last.d) return [last.w * (d > end ? Math.max(0, 1 - (d - end) / .8) : 1), last.t];
  let i = 0; while (i < p.length - 1 && p[i + 1].d < d) i++;
  const a = p[i], b = p[i + 1], u = ss(a.d, b.d, d);
  return [a.w + (b.w - a.w) * u, u < .5 ? a.t : b.t];
};
