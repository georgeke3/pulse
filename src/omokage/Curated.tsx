// Future › Curated: the queue of decorated pages the curator makes (public/curator). The page runs in a frame and talks to the app by messages:
// the app owns the database (omokage_curator, one row per path) and the microphone, so feedback and ticks are saved like everything else.
import { createPortal } from 'react-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cloud, useCloudSession } from '../cloudClient';
import { stopDictation } from './dictation';
import { Mic } from './Mic';

type Rows = Record<string, unknown>;

/** One frame for the whole session, created early and only shown or hidden, so opening Curated has nothing left to load. */
let shared: HTMLIFrameElement | null = null;
const frameEl = () => {
  if (!shared || !shared.isConnected) {
    shared = document.createElement('iframe');
    shared.title = 'Curated'; shared.src = '/curator/index.html?host=1'; shared.allow = 'microphone';
    Object.assign(shared.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', border: '0', zIndex: '100000', background: '#F4EFE6', visibility: 'hidden', pointerEvents: 'none' });
    document.body.appendChild(shared);
  }
  return shared;
};
export const preloadCurated = () => { frameEl(); };
interface Entry { id: string; title: string; category: string; version: number; item?: string }
/** a page made from chats: its content is a private row (pages/<id>), since public/curator can be read by anyone */
interface Page { off?: boolean; meta?: { title: string; category: string; version?: number } }
export interface KeptPage { id: string; title: string; category: string }

const load = async (): Promise<Rows> => {
  if (!cloud) return {};
  const rows = (await cloud.request('GET', 'omokage_curator', { query: { select: 'path,data', limit: '5000' } })) as { path: string; data: unknown }[] | null;
  return Object.fromEntries((rows ?? []).map(r => [r.path, r.data]));
};

/** How many curated pages are waiting for a look (new or updated). */
export const useCuratedCount = (tick?: unknown) => {
  const s = useCloudSession();
  const [kept, setKept] = useState<KeptPage[]>([]);
  const [n, setN] = useState(0), [has, setHas] = useState(false), [map, setMap] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        preloadCurated();
        const files = (await (await fetch('/curator/manifest.json', { cache: 'no-store' })).json()) as Entry[];
        const rows = await load();
        if (dead) return;
        const made: Entry[] = Object.entries(rows).filter(([p, d]) => p.startsWith('pages/') && (d as Page)?.meta && !(d as Page).off).map(([p, d]) => { const m = (d as Page).meta!; return { id: p.slice(6), title: m.title, category: m.category, version: m.version ?? 1 }; });
        const list = [...made, ...files];
        setKept(made.filter(e => (rows[`dossiers/${e.id}`] as { status?: string } | undefined)?.status === 'kept'));
        setHas(list.length > 0); setMap(new Map(list.filter(e => e.item).map(e => [e.item!, e.id])));
        setN(list.filter(e => { const st = (rows[`dossiers/${e.id}`] as { status?: string } | undefined)?.status; return !st || st === 'proposed' || st === 'revised'; }).length);
      } catch { /* offline: no bar */ }
    })();
    return () => { dead = true; };
  }, [s?.user.id, tick]);
  return { n, has, map, kept };
};

export const Curated = ({ onClose, focus, only, onOpenItem }: { onClose: () => void; focus?: string; only?: string[]; onOpenItem?: (id: string) => void }) => {
  const s = useCloudSession();
  const uid = s?.user.id;
  const frame = useRef<HTMLIFrameElement | null>(null);
  const onlyKey = (only ?? []).join(',');
  const rows = useRef<Rows>({});
  const last = useRef('');
  const [mics, setMics] = useState<{ x: number; y: number; w: number }[]>([]);

  const post = useCallback((m: Record<string, unknown>) => frame.current?.contentWindow?.postMessage({ kit: 1, ...m }, location.origin), []);
  const show = useCallback(() => post({ show: { focus: focus ?? null, only: onlyKey ? onlyKey.split(',') : null } }), [post, focus, onlyKey]);
  const push = useCallback(async () => {
    try { const r = await load(); const j = JSON.stringify(r); if (j !== last.current) { last.current = j; rows.current = r; post({ rows: r }); } } catch { /* retry on the next tick */ }
  }, [post]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const m = e.data as { kit?: number; op?: string; path?: string; data?: unknown } | null;
      if (!m || m.kit !== 1 || e.source !== frame.current?.contentWindow) return;
      if (m.op === 'list') { void push(); show(); }
      else if (m.op === 'close') onClose();
      else if (m.op === 'open' && typeof (m as { item?: unknown }).item === 'string') onOpenItem?.((m as unknown as { item: string }).item);
      else if (m.op === 'set' && cloud && uid && m.path) {
        rows.current = { ...rows.current, [m.path]: m.data }; last.current = JSON.stringify(rows.current);
        cloud.request('POST', 'omokage_curator', { query: { on_conflict: 'user_id,path' }, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: [{ user_id: uid, path: m.path, data: m.data }] }).catch(console.error);
      } else if (m.op === 'mics') setMics((m as { rects?: { x: number; y: number; w: number }[] }).rects ?? []);
      else if (m.op === 'dictStop') stopDictation();
    };
    window.addEventListener('message', onMsg);
    const t = setInterval(() => { if (!document.hidden) void push(); }, 8000);
    return () => { window.removeEventListener('message', onMsg); clearInterval(t); stopDictation(); };
  }, [uid, push, show, onClose, onOpenItem]);

  useEffect(() => {
    const f = frameEl(); frame.current = f;
    f.style.visibility = 'visible'; f.style.pointerEvents = 'auto';
    show(); void push();
    return () => { f.style.visibility = 'hidden'; f.style.pointerEvents = 'none'; };
  }, [show, push]);

  return createPortal(<>
    {mics.slice(0, 1).map(r => <div key="mic" className="omk" style={{ position: 'fixed', left: r.x, top: r.y, zIndex: 100001, height: 'auto', width: 'auto', overflow: 'visible', background: 'none' }}><Mic flip size={r.w} onText={t => post({ dict: { type: 'final', text: t } })} /></div>)}
  </>, document.body);
};
