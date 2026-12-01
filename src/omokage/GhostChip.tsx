import { ghostImg, type GhostMatch } from './ghosts';
import { INK2 } from './skins';

/** A small, quiet ghost Pokémon that matches the evening's shape. Renders nothing when there is no match. */
export const GhostChip = ({ m, center = false }: { m: GhostMatch | null; center?: boolean }) => {
  if (!m) return null;
  const g = m.ghost;
  const odds = g.tier === 'legendary' ? 'legendary' : g.per ? `about 1 in ${g.per >= 1000 ? Math.round(g.per / 100) * 100 : Math.round(g.per / 10) * 10 || g.per} evenings` : '';
  return (
    <div role="img" aria-label={`${m.exact ? '' : 'Close to '}${g.name}, number ${g.dex}`} style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: center ? 'center' : 'flex-start', animation: 'enter .5s .25s both' }}>
      <img src={ghostImg(g)} alt="" width={48} height={48} loading="lazy" style={{ width: 48, height: 48, borderRadius: 24, objectFit: 'cover', background: 'rgba(43,50,71,.06)' }} />
      <div style={{ textAlign: 'left', lineHeight: 1.25 }}>
        <div className="it" style={{ fontSize: 14.5 }}>{m.exact ? '' : 'close to '}{g.name}</div>
        <div style={{ fontSize: 11, color: INK2 }}>#{g.dex}{odds ? ` · ${odds}` : ''}</div>
      </div>
    </div>
  );
};
