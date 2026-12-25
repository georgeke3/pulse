// The raw things behind a page made from chats: his own words that started it, what to read, and the sources. Read from the private page row.
import { useEffect, useState } from 'react';
import { cloud } from '../cloudClient';
import { INK, INK2 } from './skins';

interface Block { t: string; text?: string; items?: { title?: string; url?: string; site?: string; why?: string; note?: string }[] }
const mem = new Map<string, Block[]>();
export const PagePieces = ({ id }: { id: string }) => {
  const [b, setB] = useState<Block[]>(() => mem.get(id) ?? []);
  useEffect(() => {
    let dead = false;
    cloud?.request('GET', 'omokage_curator', { query: { select: 'blocks:data->blocks', path: `eq.pages/${id}` } }).then(r => {
      const rows = r as { blocks: Block[] | null }[] | null, x = rows?.[0]?.blocks ?? []; mem.set(id, x); if (!dead) setB(x);
    }).catch(() => undefined);
    return () => { dead = true; };
  }, [id]);
  const said = b.filter(x => x.t === 'said' && x.text), seen = new Set<string>();
  const links = b.filter(x => x.t === 'reads' || x.t === 'sources').flatMap(x => x.items ?? []).filter(x => { if (!x.title) return false; const k = x.url || x.title; if (seen.has(k)) return false; seen.add(k); return true; });
  return <div style={{ paddingTop: 18 }}>
    {said.map((x, k) => <p key={k} className="it" style={{ fontSize: 19, lineHeight: 1.4, color: INK, padding: '4px 0 16px' }}>“{x.text}”</p>)}
    {links.map((x, k) => { const body = <><span className="serif" style={{ display: 'block', fontSize: 16, lineHeight: 1.3, color: INK }}>{x.title}</span>{x.site && <span style={{ fontSize: 12, color: INK2 }}>{x.site}</span>}</>, st = { display: 'block', padding: '12px 0', borderBottom: '1px solid rgba(43,50,71,.09)', textDecoration: 'none' };
      return x.url?.startsWith('https://') ? <a key={k} href={x.url} target="_blank" rel="noreferrer" style={st}>{body}</a> : <div key={k} style={st}>{body}</div>; })}
  </div>;
};
