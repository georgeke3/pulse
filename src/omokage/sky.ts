// The picture behind the pulse: by night a moon that fills a tenth with each answer, by day a sun that climbs a tenth, with ten lights
// (stars, or rays) that he lights one by one. After the last answer they slide into the ten points of the pulse circle, on the full disc.
// Two canvases: `back` holds the sky and the disc, `front` the lights, the shape and the sparks. A matched ghost sits between them.

export interface Box { x: number; y: number; w: number; h: number }
export interface Circle { cx: number; cy: number; R: number }

const TAU = Math.PI * 2;
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const p = clamp(x); return p * p * p * (p * (p * 6 - 15) + 10); };
const LINE = '43,58,99';                                   // the shape's own colour, on either disc

interface Spring { x: number; t: number; v: number; k: number; d: number }
const spring = (k: number, d: number): Spring => ({ x: 0, t: 0, v: 0, k, d });
interface Flight { x: number; y: number; k: number; v: number; p: number; tail: [number, number][]; vals: number[] }
interface Bit { x: number; y: number; vx: number; vy: number; r: number; p: number; d: number }

/** Is the sun down? Sunrise and sunset for his latitude, on the phone's own clock (good to a few minutes). */
export const isNight = (now = new Date()): boolean => {
  const y = now.getFullYear(), day = Math.floor((now.getTime() - new Date(y, 0, 0).getTime()) / 864e5);
  const winter = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset());
  const dst = (winter - now.getTimezoneOffset()) / 60;
  const lat = 43.7 * Math.PI / 180, dec = -23.44 * Math.PI / 180 * Math.cos(TAU * (day + 10) / 365);
  const half = Math.acos(Math.max(-1, Math.min(1, -Math.tan(lat) * Math.tan(dec)))) * 12 / Math.PI;
  const noon = 12.3 + dst, h = now.getHours() + now.getMinutes() / 60;
  return h < noon - half || h > noon + half;
};

export class Sky {
  private b: CanvasRenderingContext2D; private f: CanvasRenderingContext2D;
  private W = 0; private H = 0; private box: Box = { x: 0, y: 0, w: 1, h: 1 }; private end: Circle = { cx: 0, cy: 0, R: 1 };
  private val: Spring[]; private vals: number[]; private prog = spring(110, 13);
  private Z = 0; private P = 0; private Q = 0; private closing = 0; private back = 0; private from = [0, 0, 0];
  private pulse = 0; private flights: Flight[] = []; private bits: Bit[] = []; private rings: { x: number; y: number; s: number; p: number }[] = [];
  private raf = 0; private last = 0; private burst = false;
  private still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  private cb: HTMLCanvasElement; private cf: HTMLCanvasElement; private night: boolean;

  constructor(cb: HTMLCanvasElement, cf: HTMLCanvasElement, night: boolean, vals: number[]) {
    this.cb = cb; this.cf = cf; this.night = night;
    this.b = cb.getContext('2d')!; this.f = cf.getContext('2d')!;
    this.vals = vals; this.val = vals.map(() => spring(190, 17)); this.set(vals);
    this.raf = requestAnimationFrame(this.frame);
  }
  stop() { cancelAnimationFrame(this.raf); }
  /** What each light should show right now (0 = not answered). */
  private set(vals: number[]) { this.vals = vals; vals.forEach((v, k) => { this.val[k].t = v; }); this.prog.t = vals.filter(Boolean).length; }
  layout(W: number, H: number, box: Box | null, end: Circle | null) {
    const d = Math.min(3, window.devicePixelRatio || 1);
    if (W !== this.W || H !== this.H) { this.W = W; this.H = H; for (const c of [this.cb, this.cf]) { c.width = W * d; c.height = H * d; } this.b.setTransform(d, 0, 0, d, 0, 0); this.f.setTransform(d, 0, 0, d, 0, 0); }
    if (box) this.box = box;
    if (end) this.end = end;
  }
  /** A spark from the tapped answer to its light; the light, and the disc, change when it lands. */
  answer(k: number, vals: number[], x: number, y: number) {
    if (this.still) { this.set(vals); return; }
    this.flights.push({ x, y, k, v: vals[k], p: 0, tail: [], vals });
  }
  /** Draw the lights together into the circle (`now`: it was already done, so just show it). */
  close(now: boolean) { this.closing = now || this.still ? 1 : performance.now(); this.back = 0; this.burst = now || this.still; }
  reopen() { if (!this.closing) return; this.closing = 0; this.back = performance.now(); this.from = [this.Z, this.P, this.Q]; }

  /* ---------- where things are ---------- */
  private hy() { return this.box.y + this.box.h - 12; }                                   // the horizon, by day
  private disc(): Circle {
    const { box, end, Z, W } = this, p = clamp(this.prog.x / this.val.length);
    const s = this.night ? { cx: W / 2, cy: box.y + box.h * .5, R: Math.min(box.h * .33, W * .29, 90) }
      : { cx: W / 2, cy: this.hy() + mix(box.h * .37, -box.h * .4, p), R: Math.min(box.h * .33, W * .24) };
    return { cx: mix(s.cx, end.cx, Z), cy: mix(s.cy, end.cy, Z), R: mix(s.R, end.R * 1.05, Z) };
  }
  private spoke(k: number, v: number): [number, number] { const { cx, cy, R } = this.end, a = -Math.PI / 2 + TAU * k / this.val.length; return [cx + R * v / 4 * Math.cos(a), cy + R * v / 4 * Math.sin(a)]; }
  /** a light on its way from its place in the sky to its point on the circle; also the direction a ray points */
  private light(k: number, v: number): { x: number; y: number; a: number; q: number } {
    const n = this.val.length, { box, W } = this, q = ease(this.P * 1.5 - k * .05), [ex, ey] = this.spoke(k, v), ea = -Math.PI / 2 + TAU * k / n;
    if (this.night) {
      const a = -Math.PI * .95 + TAU * k / n + .35, r = Math.min(box.h * .41, W * .36, 112) * (1.3 + .16 * Math.sin(k * 2.4));
      const x = Math.max(18, Math.min(W - 18, W / 2 + r * 1.14 * Math.cos(a))), y = Math.max(box.y + 6, Math.min(box.y + box.h - 14, box.y + box.h * .5 + r * .9 * Math.sin(a)));
      return { x: mix(x, ex, q), y: mix(y, ey, q), a: ea, q };
    }
    const a = Math.PI + Math.PI * (k + .5) / n, x = W / 2 + Math.min(W * .41, 190) * Math.cos(a), y = this.hy() + box.h * .84 * Math.sin(a);
    return { x: mix(x, ex, q), y: mix(y, ey, q), a: Math.atan2(y - this.hy(), x - W / 2), q };
  }

  /* ---------- drawing ---------- */
  private rgb() { return this.night ? '245,222,170' : '236,160,54'; }
  private dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fillStyle = c; g.fill(); }
  private glow(g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, c = this.rgb()) {
    if (r <= 0 || a <= 0) return;
    const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${Math.min(1, a)})`); q.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  private drawMoon(t: number) {
    const g = this.b, { W, H, Q } = this, o = this.disc(), R = o.R * (1 + this.pulse * .045), p = clamp(this.prog.x / this.val.length);
    for (let k = 0; k < 46; k++) this.dot(g, (k * 97.3) % W, 30 + (k * 61.7) % (H * .74), k % 5 ? .8 : 1.2, `rgba(243,238,226,${.2 + .16 * Math.sin(t * 1.3 + k)})`);
    this.glow(g, o.cx, o.cy, R * (1.6 + p * .8), .1 + .26 * p + this.pulse * .2);
    this.dot(g, o.cx, o.cy, R, '#2C3654');
    if (p < .004) return;
    g.save(); g.beginPath(); g.arc(o.cx, o.cy, R, 0, TAU); g.clip();
    const e = Math.cos(p * Math.PI);
    g.beginPath(); g.arc(o.cx, o.cy, R, -Math.PI / 2, Math.PI / 2); g.ellipse(o.cx, o.cy, Math.abs(e) * R, R, 0, Math.PI / 2, -Math.PI / 2, e > 0);
    const q = g.createRadialGradient(o.cx - R * .3, o.cy - R * .35, R * .1, o.cx, o.cy, R * 1.1);
    q.addColorStop(0, '#FFF9E8'); q.addColorStop(.7, '#F3DFAE'); q.addColorStop(1, '#DDBB74');
    g.fillStyle = q; g.fill(); g.clip();
    for (const [a, b, r] of [[-.3, -.2, .2], [.28, .24, .26], [.1, -.5, .12], [-.1, .5, .14], [.52, -.2, .1]]) this.dot(g, o.cx + a * R, o.cy + b * R, r * R, `rgba(190,150,85,${.2 * (1 - Q * .7)})`);
    g.restore();
  }
  private hill(g: CanvasRenderingContext2D, dy: number, amp: number, ph: number) { const { W } = this, y = this.hy() + dy; g.beginPath(); g.moveTo(-10, y); for (let x = -10; x <= W + 10; x += 14) g.lineTo(x, y - amp * Math.sin(x / W * Math.PI * 1.6 + ph)); }
  private drawSun(t: number) {
    const g = this.b, { W, H, Z } = this, o = this.disc(), R = o.R * (1 + this.pulse * .045), p = clamp(this.prog.x / this.val.length), up = mix(.25, 1, p);
    this.glow(g, o.cx, Math.min(o.cy, this.hy() + Z * H), R * (2.1 + p * .7), .2 + .3 * p + this.pulse * .2, '255,196,92');
    g.save();
    if (Z < 1) { this.hill(g, 2 + Z * H, 7 * (1 - Z), .4); g.lineTo(W + 10, -10); g.lineTo(-10, -10); g.closePath(); g.clip(); }
    const s = R * (1.13 + .02 * Math.sin(t * 1.6)); this.glow(g, o.cx, o.cy, s * 1.25, .75, '255,214,130');
    const q = g.createRadialGradient(o.cx - R * .2, o.cy - R * .25, R * .05, o.cx, o.cy, R * 1.05);
    q.addColorStop(0, '#FFFBEA'); q.addColorStop(.55, '#FFE39A'); q.addColorStop(1, '#F7BC53'); this.dot(g, o.cx, o.cy, R, '#fff'); g.beginPath(); g.arc(o.cx, o.cy, R, 0, TAU); g.fillStyle = q; g.fill();
    g.restore();
    if (Z < .98) for (const [dy, amp, ph, c] of [[2, 7, .4, '232,214,170'], [14, 6, 2.6, '214,222,196']] as const) {
      const y = this.hy() + dy, l = g.createLinearGradient(0, y - amp, 0, y + 46); l.addColorStop(0, `rgba(${c},${.95 * up * (1 - Z)})`); l.addColorStop(1, `rgba(${c},0)`);
      this.hill(g, dy, amp, ph); g.lineTo(W + 10, y + 50); g.lineTo(-10, y + 50); g.closePath(); g.fillStyle = l; g.fill();
    }
  }
  private poly(g: CanvasRenderingContext2D, v: (k: number) => number) { g.beginPath(); for (let k = 0; k < this.val.length; k++) { const [x, y] = this.spoke(k, v(k)); if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); }
  private drawShape() {
    const g = this.f, { P, Q, vals } = this, n = vals.length, a = ease((P - .55) / .45);
    if (a <= 0) return;
    g.lineWidth = .9; for (let v = 1; v <= 4; v++) { this.poly(g, () => v); g.strokeStyle = `rgba(${LINE},${(v < 4 ? .15 : .3) * a})`; g.stroke(); }
    if (Q <= 0) return;
    this.poly(g, k => vals[k]); g.fillStyle = `rgba(70,98,160,${.27 * Q + this.pulse * .12})`; g.fill();
    g.beginPath(); const m = Q * n, w = Math.floor(m);
    for (let k = 0; k <= w; k++) { const [x, y] = this.spoke(k % n, vals[k % n]); if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    if (m < n) { const p = this.spoke(w % n, vals[w % n]), q = this.spoke((w + 1) % n, vals[(w + 1) % n]); g.lineTo(mix(p[0], q[0], m - w), mix(p[1], q[1], m - w)); }
    g.strokeStyle = '#2B3A63'; g.lineWidth = 2.2; g.lineJoin = 'round'; g.stroke();
  }
  private drawLights(t: number) {
    const g = this.f, c = this.rgb();
    this.val.forEach((s, k) => {
      const l = this.light(k, this.vals[k]), { x, y, q } = l;
      if (s.x <= .05) { if (q < .5) this.dot(g, x, y, this.night ? 1.8 : 2.4, this.night ? `rgba(200,208,232,${.5 * (1 - q * 2)})` : `rgba(176,132,60,${.5 * (1 - q * 2)})`); return; }
      const beat = 1 + .1 * Math.sin(t * 2 + k * 1.9);
      if (q > .3) this.dot(g, x, y, mix(0, 6.4, ease((q - .3) / .7)), '#2B3A63');
      if (this.night) {
        const r = mix(1.3 + s.x * .95, 3.4, q) * (q < 1 ? beat : 1);
        this.glow(g, x, y, r * 4.4, .34 * (1 - this.Q));
        g.beginPath(); for (let a = 0; a < 8; a++) { const rr = a % 2 ? r * .42 : r * 1.55, an = a * Math.PI / 4; g.lineTo(x + rr * Math.cos(an), y + rr * Math.sin(an)); } g.closePath(); g.fillStyle = '#FFF3D2'; g.fill();
        return;
      }
      if (q < 1) {                                       // a ray: a petal of light pointing away from the sun, longer for a better answer
        const len = (5 + s.x * 4.6) * (1 - q) * beat, w = (2.4 + s.x * .55) * (1 - q);
        this.glow(g, x, y, 20 * (1 - q), .28, c);
        g.save(); g.translate(x, y); g.rotate(l.a); g.beginPath(); g.moveTo(-len * .8, 0); g.quadraticCurveTo(-len * .1, w * 1.7, len, 0); g.quadraticCurveTo(-len * .1, -w * 1.7, -len * .8, 0); g.fillStyle = '#E8982C'; g.fill(); g.restore();
      }
      if (q > .3) this.dot(g, x, y, 3.4 * ease((q - .3) / .7), '#FFF8E6');
    });
  }
  private spray(x: number, y: number, n: number, s: number) { if (this.still) return; for (let k = 0; k < n; k++) { const a = TAU * k / n + Math.random() * .5, v = s * (.5 + Math.random()); this.bits.push({ x, y, vx: v * Math.cos(a), vy: v * Math.sin(a), r: 1.2 + Math.random() * 1.8, p: 0, d: .5 + Math.random() * .5 }); } }
  private drawSparks(dt: number) {
    const g = this.f, c = this.rgb();
    this.flights = this.flights.filter(f => {
      f.p += dt / .46;
      const p = Math.min(1, f.p), e = 1 - (1 - p) ** 2.4, u = 1 - e, to = this.light(f.k, f.v);
      const mx = (f.x + to.x) / 2 + (f.x < this.W / 2 ? -46 : 46), my = Math.min(f.y, to.y) + Math.abs(f.y - to.y) * .32;
      const x = u * u * f.x + 2 * u * e * mx + e * e * to.x, y = u * u * f.y + 2 * u * e * my + e * e * to.y;
      f.tail.push([x, y]); if (f.tail.length > 9) f.tail.shift();
      f.tail.forEach(([a, b], q) => this.dot(g, a, b, q * .55, `rgba(${c},${q * .055})`));
      this.glow(g, x, y, 20, .6); this.dot(g, x, y, 5.4, '#fff'); this.dot(g, x, y, 3.8, `rgb(${c})`);
      if (p < 1) return true;
      this.set(f.vals); if (this.val[f.k].x < .3) this.val[f.k].x = .3;
      this.pulse = 1; this.rings.push({ x, y, s: 28, p: 0 }); this.spray(x, y, 9, 70);
      return false;
    });
    this.rings = this.rings.filter(r => { r.p += dt / .6; if (r.p >= 1) return false; if (r.p < 0) return true; g.beginPath(); g.arc(r.x, r.y, 6 + r.s * (1 - (1 - r.p) ** 3), 0, TAU); g.strokeStyle = `rgba(${c},${.75 * (1 - r.p)})`; g.lineWidth = 2.2 * (1 - r.p) + .3; g.stroke(); return true; });
    this.bits = this.bits.filter(b => { b.p += dt / b.d; if (b.p >= 1) return false; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .965; b.vy = b.vy * .965 + 40 * dt; this.dot(g, b.x, b.y, b.r * (1 - b.p * .6), `rgba(${c},${1 - b.p})`); return true; });
  }
  private frame = (ms: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const t = ms / 1000, dt = Math.min(.032, this.last ? t - this.last : .016); this.last = t;
    for (const s of [...this.val, this.prog]) for (let k = 0; k < 2; k++) { if (this.still) { s.x = s.t; s.v = 0; } else { s.v += ((s.t - s.x) * s.k - s.v * s.d) * dt / 2; s.x += s.v * dt / 2; } }
    this.pulse = this.still ? 0 : this.pulse * Math.exp(-dt * 5.5);
    if (this.closing) {
      const e = this.closing === 1 ? 9 : Math.max(0, (ms - this.closing) / 1000 - .4);           // the last spark lands first
      this.Z = ease(e / .8); this.P = ease((e - .3) / 1.3); this.Q = ease((e - 1.5) / .55);
      if (this.Q >= 1 && !this.burst) { this.burst = true; this.pulse = 1.7; const { cx, cy, R } = this.end; this.rings.push({ x: cx, y: cy, s: R * 1.7, p: 0 }, { x: cx, y: cy, s: R * 1.25, p: -.2 }); this.vals.forEach((v, k) => { if (v) this.spray(...this.spoke(k, v), 5, 80); }); }
    } else if (this.back) { const p = 1 - ease((ms - this.back) / 420); [this.Z, this.P, this.Q] = this.from.map(x => x * p); if (p <= 0) this.back = 0; }
    this.b.clearRect(0, 0, this.W, this.H); this.f.clearRect(0, 0, this.W, this.H);
    if (this.night) this.drawMoon(t); else this.drawSun(t);
    this.drawShape(); this.drawLights(t); this.drawSparks(dt);
  };
}
/** How long the closing takes before the shape is whole (ms): the summary's words wait for it. */
export const CLOSE_MS = 2350;
