// Sorting the inbox. The canvas engine does the feel; this file turns inbox things into cards, guesses where they go, and saves every move.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { haptic } from '../haptics';
import { INBOX, isCapsule, parentOf } from '../capsules';
import { artUrl, freeIcon, iconOf } from '../capIcons';
import { CapEdit, type CapInfo } from '../CapEdit';
import { GROUPS, groupOf, type Group } from '../cats';
import { getThumbUrl } from '../images';
import { imgsOf, useItems, type Item } from '../items';
import { homeCaps, isArchived, subCaps } from '../looks';
import { isNight } from '../sky';
import { classify } from '../tiles';

interface Pic { src: string | (() => Promise<string | null>); w: number; h: number }
interface Thing { id: string; k: 'photo' | 'post' | 'link' | 'note'; t?: string; by?: string; at?: string; av?: string; site?: string; d?: string; imgs: Pic[] }
const thing = (i: Item): Thing => {
  const a = classify(i), l = a.link, mine: Pic[] = imgsOf(i).map(r => ({ src: () => getThumbUrl(r.id), w: r.w, h: r.h }));
  if (l?.kind === 'tweet') { const au = typeof l.author === 'object' ? l.author : {}; return { id: i.id, k: 'post', by: au.name || au.handle, at: au.handle, av: au.avatar, t: l.article?.title || l.text || '', imgs: mine.length ? mine : (l.photos ?? []).map(p => ({ src: p.url, w: p.w ?? 0, h: p.h ?? 0 })) }; }
  if (a.kind === 'web-image') return { id: i.id, k: 'photo', imgs: mine.length ? mine : [{ src: l?.image || a.url!, w: 0, h: 0 }] };
  if (a.url) return { id: i.id, k: 'link', site: l?.site || a.host, t: l?.title || a.text || a.host, d: a.text && l?.title ? a.text : l?.desc, imgs: mine.filter(p => p.w > 160).length ? mine.filter(p => p.w > 160) : l?.image ? [{ src: l.image, w: 0, h: 0 }] : [] };
  if (mine.length) return a.text ? { id: i.id, k: 'link', t: a.text, imgs: mine } : { id: i.id, k: 'photo', imgs: mine };
  return { id: i.id, k: 'note', t: i.body, imgs: [] };
};

const STOP = new Set('the and for with from that this your you are was what how who why not but all can its our out has have into just like more one about when they them then than will would been com www http https'.split(' '));
const words = (s: string) => new Set((s.toLowerCase().match(/[\p{L}\d]{3,}/gu) ?? []).filter(w => !STOP.has(w)).map(w => w.replace(/s$/, '')));
const textOf = (i: Item) => { const a = classify(i), l = a.link; return [a.text, l?.title, l?.text, l?.desc, l?.site].filter(Boolean).join(' '); };

export interface Did { file: (id: string, cap: string) => void; make: (ids: string[], c: CapInfo, into?: string | null) => string; archive: (id: string) => void; back: (was: Item) => void; unmake: (id: string) => void }
export const Sorter = ({ did, onClose, onOpen, gone }: { did: Did; onClose: () => void; onOpen: (id: string) => void; /** ids dealt with on the opened page meanwhile */ gone: string[] }) => {
  const { items } = useItems();
  const cv = useRef<HTMLCanvasElement>(null), eng = useRef<{ undo: () => void; next: () => void; drop: (id: string) => void; destroy: () => void } | null>(null);
  const live = useRef(items); live.current = items;
  const [night] = useState(() => isNight());
  const [st, setSt] = useState({ undo: false, ended: false, left: 0 });
  const [now, setNow] = useState<string | null>(null);   // the thing waiting to be sorted, for its link
  const [name, setName] = useState<{ v: CapInfo; done: (r: CapInfo | null) => void } | null>(null);
  const cb = useRef({ did, onOpen }); cb.current = { did, onOpen };

  useEffect(() => {
    let dead = false;
    const all = live.current, inbox = all.filter(i => i.kind === 'future' && !isCapsule(i) && parentOf(i) === INBOX).sort((a, b) => b.at.localeCompare(a.at));
    // the ones on Future's home, then whatever is tucked inside them, however deep
    const caps = homeCaps(all).filter(c => !isArchived(c));
    for (let k = 0; k < caps.length; k++) caps.push(...subCaps(caps[k].id, all).filter(c => !caps.includes(c)));
    // what a capsule is about: its name counts most, then what is already in it
    const about = caps.map(c => ({ id: c.id, name: words(c.title ?? ''), in: words(all.filter(i => parentOf(i) === c.id).map(textOf).join(' ')), hosts: new Set(all.filter(i => parentOf(i) === c.id).map(i => classify(i).host).filter(h => h && !/^(x|twitter)\.com$/.test(h))) }));
    const was = new Map<string, Item>();   // each thing as it was, for undo
    const css = getComputedStyle(cv.current!.parentElement!), px = (v: string) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;visibility:hidden;height:${v}`; cv.current!.parentElement!.append(d); const h = d.getBoundingClientRect().height; d.remove(); return h; };
    const top = px(css.getPropertyValue('--top') || '0px'), bot = px(css.getPropertyValue('--bot') || '10px');
    void Promise.all([import('./engine'), document.fonts?.load('400 18px Lora').catch(() => undefined)]).then(([m]) => {
      if (dead || !cv.current) return;
      eng.current = m.createSorter(cv.current, {
        items: inbox.map(thing), night, top, bot: Math.max(10, bot - 8), art: artUrl,
        caps: caps.map(c => ({ id: c.id, n: c.title || 'Untitled', i: iconOf(c), group: groupOf(c), p: c.meta?.sub ? parentOf(c) : null })),
        suggest: (id: string) => {
          const i = live.current.find(x => x.id === id); if (!i) return [];
          const w = words(textOf(i)), host = classify(i).host, sug = i.meta?.sug;
          const score = about.map(a => { let s = 0; for (const x of w) s += a.name.has(x) ? 3 : a.in.has(x) ? 1 : 0; return { id: a.id, s: s / Math.sqrt(4 + a.in.size / 12) + (a.hosts.has(host) ? 1.2 : 0) }; }).filter(x => x.s >= 1).sort((x, y) => y.s - x.s).map(x => x.id);
          return [...(typeof sug === 'string' ? [sug] : []), ...score].slice(0, 3);
        },
        fresh: (id: string, used: string[]) => { const n = live.current.find(x => x.id === id)?.meta?.sugName; return { name: typeof n === 'string' ? n : '', icon: freeIcon(id, used) }; },
        onFile: (id: string, cap: string) => { was.set(id, live.current.find(x => x.id === id)!); cb.current.did.file(id, cap); },
        onArchive: (id: string) => { was.set(id, live.current.find(x => x.id === id)!); cb.current.did.archive(id); },
        onMake: (ids: string[], { into, ...c }: CapInfo & { into?: string | null }) => { ids.forEach(id => was.set(id, live.current.find(x => x.id === id)!)); return cb.current.did.make(ids, c, into); },
        onUndo: (h: { ids: string[]; cap?: string; made: boolean; skip: boolean }) => { if (!h.skip) h.ids.forEach(id => { const x = was.get(id); if (x) cb.current.did.back(x); }); if (h.made && h.cap) cb.current.did.unmake(h.cap); },
        onOpen: (id: string) => cb.current.onOpen(id),
        onName: (v: CapInfo, done: (r: CapInfo | null) => void) => setName({ v: { ...v, group: (v.group ?? GROUPS[1].k) as Group }, done }),
        onTick: (n: number) => haptic(n), onState: setSt, onNow: setNow,
      });
    });
    return () => { dead = true; eng.current?.destroy(); eng.current = null; };
  }, [night]);
  useEffect(() => { gone.forEach(id => eng.current?.drop(id)); }, [gone]);

  const cur = now ? items.find(i => i.id === now) : undefined, url = cur ? classify(cur).url : undefined;
  const ink = night ? '#F1EEE7' : '#2B3247';
  return createPortal(
    <div className="omk sorter" data-mode="future" style={{ background: night ? '#4A5169' : '#E9EEF5', color: ink }}>
      <canvas ref={cv} aria-label="Sort the inbox" />
      <div className="so-t"><button onClick={onClose}>Close</button><button disabled={!st.undo} onClick={() => eng.current?.undo()}>Undo</button></div>
      {url && !st.ended && <a className="so-l" href={url} target="_blank" rel="noreferrer" style={{ boxShadow: `inset 0 0 0 1px ${ink}38` }}>Open ↗</a>}
      {st.ended && <div className="so-e">
        {st.left > 0 && <button className="press" onClick={() => eng.current?.next()} style={{ background: night ? '#F1EEE7' : '#2B3247', color: night ? '#2B3247' : '#fff' }}>Next {Math.min(16, st.left)}</button>}
        <button className="press" onClick={onClose} style={st.left > 0 ? { boxShadow: `inset 0 0 0 1px ${ink}44` } : { background: night ? '#F1EEE7' : '#2B3247', color: night ? '#2B3247' : '#fff' }}>Done</button>
      </div>}
      {name && <CapEdit v={name.v} onClose={() => { name.done(null); setName(null); }} onSave={r => { name.done(r); setName(null); }} />}
    </div>, document.body);
};
