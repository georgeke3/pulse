import { ghostImg, ghostLine, type GhostMatch } from './ghosts';

/** The matched ghost as a faint, desaturated watercolour behind a radar (SVG fragment), with a slow wisp drifting off it.
    Draw it before the polygon so the shape's own lines stay clear on top. */
export const GhostBack = ({ m, cx, cy, R, wisp = true }: { m: GhostMatch; cx: number; cy: number; R: number; wisp?: boolean }) => {
  const s = R * 1.7, x = cx - s / 2, y = cy - s / 2, href = ghostImg(m.ghost);
  return (
    <g style={{ animation: 'ghostin 1.1s .2s both' }}>
      <title>{ghostLine(m)}</title>
      <defs>
        <radialGradient id="gfade"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <mask id="gmask"><circle cx={cx} cy={cy} r={s / 2} fill="url(#gfade)" /></mask>
        <filter id="gsoft" x="-10%" y="-10%" width="120%" height="120%"><feColorMatrix type="saturate" values=".35" /><feGaussianBlur stdDeviation=".7" /></filter>
        <filter id="gwisp" x="-20%" y="-20%" width="140%" height="140%"><feColorMatrix type="saturate" values=".2" /><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      {wisp && <g style={{ animation: 'ghostdrift 7s ease-in-out infinite', transformOrigin: `${cx}px ${cy}px` }}>
        <image href={href} x={x - s * .04} y={y - s * .06} width={s * 1.08} height={s * 1.08} mask="url(#gmask)" filter="url(#gwisp)" opacity=".16" preserveAspectRatio="xMidYMid slice" style={{ mixBlendMode: 'multiply' }} />
      </g>}
      <image href={href} x={x} y={y} width={s} height={s} mask="url(#gmask)" filter="url(#gsoft)" opacity=".26" preserveAspectRatio="xMidYMid slice" style={{ mixBlendMode: 'multiply' }} />
    </g>
  );
};
