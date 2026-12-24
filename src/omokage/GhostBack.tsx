import { useRef, useState } from 'react';
import { ghostImg, ghostLine, type GhostMatch } from './ghosts';

/** The matched ghost as a faint, desaturated watercolour behind a radar (SVG fragment). Press and hold the radar and it
    comes forward: less faded, full colour, and the wisps behind it start to drift. Draw before the polygon so the shape's
    own lines stay clear on top. */
export const GhostBack = ({ m, cx, cy, R, a = .26 }: { m: GhostMatch; cx: number; cy: number; R: number; /** how strongly it shows at rest */ a?: number }) => {
  const [held, setHeld] = useState(false);
  const t0 = useRef(0), long = useRef(false);
  const s = R * 1.7, x = cx - s / 2, y = cy - s / 2, href = ghostImg(m.ghost);
  const fade = 'opacity .45s ease';
  return (
    <g>
      <title>{ghostLine(m)}</title>
      <defs>
        <radialGradient id="gfade"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <mask id="gmask"><circle cx={cx} cy={cy} r={s / 2} fill="url(#gfade)" /></mask>
        <filter id="gsoft" x="-10%" y="-10%" width="120%" height="120%"><feColorMatrix type="saturate" values=".35" /><feGaussianBlur stdDeviation=".7" /></filter>
        <filter id="gwisp" x="-20%" y="-20%" width="140%" height="140%"><feColorMatrix type="saturate" values=".2" /><feGaussianBlur stdDeviation="5" /></filter>
        <filter id="gwispc" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4" /></filter>
      </defs>
      <g style={{ animation: 'ghostin 1.1s .2s both' }}>
        {/* wisps: a slow drift at rest, livelier while held */}
        <g style={{ animation: `ghostdrift ${held ? 4 : 11}s ease-in-out infinite`, transformOrigin: `${cx}px ${cy}px` }}>
          <image href={href} x={x - s * .04} y={y - s * .06} width={s * 1.08} height={s * 1.08} mask="url(#gmask)" filter="url(#gwisp)" opacity={held ? 0 : .16} preserveAspectRatio="xMidYMid slice" style={{ mixBlendMode: 'multiply', transition: fade }} />
          <image href={href} x={x - s * .06} y={y - s * .08} width={s * 1.12} height={s * 1.12} mask="url(#gmask)" filter="url(#gwispc)" opacity={held ? .34 : 0} preserveAspectRatio="xMidYMid slice" style={{ mixBlendMode: 'multiply', transition: fade }} />
        </g>
        {/* the ghost itself: faded and desaturated, crossfading to full colour, breathing gently */}
        <g style={{ animation: `ghostbreathe ${held ? 3 : 6.5}s ease-in-out infinite`, transformOrigin: `${cx}px ${cy}px` }}>
        <image href={href} x={x} y={y} width={s} height={s} mask="url(#gmask)" filter="url(#gsoft)" opacity={held ? 0 : a} preserveAspectRatio="xMidYMid slice" style={{ mixBlendMode: 'multiply', transition: fade }} />
        <image href={href} x={x} y={y} width={s} height={s} mask="url(#gmask)" opacity={held ? Math.max(.78, a + .2) : 0} preserveAspectRatio="xMidYMid slice" style={{ mixBlendMode: 'multiply', transition: fade }} />
        </g>
      </g>
      <circle cx={cx} cy={cy} r={R * 1.05} fill="transparent" style={{ pointerEvents: 'all', WebkitTouchCallout: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
        onPointerDown={() => { t0.current = Date.now(); long.current = false; setHeld(true); }}
        onPointerUp={() => { long.current = Date.now() - t0.current > 280; setHeld(false); }}
        onPointerCancel={() => setHeld(false)} onPointerLeave={() => setHeld(false)}
        onContextMenu={e => e.preventDefault()}
        onClick={e => { if (long.current) { e.stopPropagation(); long.current = false; } }} />
    </g>
  );
};
