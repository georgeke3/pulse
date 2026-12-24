// Small shared maths for the world view.
export type V3 = [number, number, number];
export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const sm = (x: number) => { const v = clamp(x); return v * v * (3 - 2 * v); };
export const hash = (x: number, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const rgb = (h: string): number[] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mixc = (a: number[], b: number[], p: number) => a.map((x, i) => x + (b[i] - x) * p);
export const css = (c: number[], a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;
