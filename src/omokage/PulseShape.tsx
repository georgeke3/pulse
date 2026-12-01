import { INK } from './skins';
import { ghostImg, ghostLine, type GhostMatch } from './ghosts';

/** One evening's ten answers as a radar: rings at 1–4, an optional dashed reference, labels around the edge. */
export const PulseShape = ({ vals, names, against: refVals, rgb = '200,161,90', labels = true, ghost = null }: { vals: number[]; names: string[]; against?: number[] | null; rgb?: string; labels?: boolean; ghost?: GhostMatch | null }) => {
  const W = 340, H = 250, cx = W / 2, cy = H / 2, R = 78, n = vals.length;
  const ang = (k: number) => -Math.PI / 2 + 2 * Math.PI * k / n;
  const pt = (k: number, v: number, r = R) => [cx + r * v / 4 * Math.cos(ang(k)), cy + r * v / 4 * Math.sin(ang(k))];
  const poly = (f: (k: number) => number) => Array.from({ length: n }, (_, k) => pt(k, f(k)).map(z => z.toFixed(1)).join(',')).join(' ');
  return (
    <svg viewBox={labels ? `0 0 ${W} ${H}` : `${cx - R - 3} ${cy - R - 3} ${2 * R + 6} ${2 * R + 6}`} style={{ width: '100%', height: labels ? undefined : '100%', display: 'block' }} role="img" aria-label="That evening's answers">
      {[1, 2, 3, 4].map(v => <polygon key={v} points={poly(() => v)} fill="none" stroke={INK} strokeWidth=".6" opacity={v < 4 ? .08 : .2} />)}
      {ghost && <g><title>{ghostLine(ghost)}</title><defs><radialGradient id="gfade"><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient><mask id="gmask"><circle cx={cx} cy={cy} r={R * .8} fill="url(#gfade)" /></mask></defs><image href={ghostImg(ghost.ghost)} x={cx - R * .8} y={cy - R * .8} width={R * 1.6} height={R * 1.6} mask="url(#gmask)" opacity=".5" preserveAspectRatio="xMidYMid slice" style={{ mixBlendMode: 'multiply' }} /></g>}
      {refVals && <polygon points={poly(k => refVals[k] || 0)} fill="none" stroke="#8A8FA3" strokeWidth="1" strokeDasharray="3 3" />}
      <polygon points={poly(k => vals[k] || 0)} fill={`rgba(${rgb},.26)`} stroke={`rgb(${rgb})`} strokeWidth="1.4" strokeLinejoin="round" />
      {vals.map((v, k) => { if (!v) return null; const [x, y] = pt(k, v); return <circle key={k} cx={x} cy={y} r={labels ? 3 : 0} fill="#fff" stroke={`rgb(${rgb})`} strokeWidth="1.3" />; })}
      {labels && names.map((nm, k) => {
        const [x, y] = pt(k, 4, R + 12), c = Math.cos(ang(k));
        return <text key={k} x={x} y={y + 3} textAnchor={Math.abs(c) < .2 ? 'middle' : c > 0 ? 'start' : 'end'} fontSize="9" fill="#646B7E">{nm}</text>;
      })}
    </svg>
  );
};

/** Colour of a day's balance, matching the calendar: ember when load won, sky when rest did, ink when even, gold when nothing was logged. */
export const balRgb = (bal: number | undefined) => bal === undefined ? '200,161,90' : Math.abs(bal) < 12 ? '43,50,71' : bal < 0 ? '208,122,85' : '111,143,181';
