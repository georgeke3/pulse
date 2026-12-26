// Looks: the curated page of a capsule. This keeps a small list of which pages exist (cached on the phone, refreshed quietly) and works
// out what is new in Future: a page he has not opened at its latest version, or something added to a capsule for him (meta.by = 'claude').
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { cloud, useCloudSession } from '../cloudClient';
import { capsuleIdFor, isCapsule, parentOf, ARCH, ROOT, TRASH } from './capsules';
import { freeIcon } from './capIcons';
import { useItems, type Item } from './items';

export interface Look { id: string; title: string; category: string; version: number; item?: string; status?: string; made?: boolean }
const KEY = 'omk_looks_v1';
let looks: Look[] = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } })();
let fresh = false;   // true once this session has heard from the server
const subs = new Set<() => void>();
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

let busy: Promise<void> | null = null;
export const refreshLooks = () => (busy ??= (async () => {
  try {
    if (!cloud?.getSession()) return;
    const [files, rows] = await Promise.all([
      fetch('/curator/manifest.json', { cache: 'no-store' }).then(r => r.json()) as Promise<Look[]>,
      cloud.request('GET', 'omokage_curator', { query: { select: 'path,meta:data->meta,off:data->off,status:data->>status', or: '(path.like.pages/*,path.like.dossiers/*)', limit: '5000' } }) as Promise<{ path: string; meta: Look | null; off: boolean | null; status: string | null }[] | null>,
    ]);
    const st = new Map((rows ?? []).filter(r => /^dossiers\/[^/]+$/.test(r.path)).map(r => [r.path.slice(9), r.status ?? undefined]));
    const made = (rows ?? []).filter(r => r.path.startsWith('pages/') && r.meta && !r.off).map(r => ({ id: r.path.slice(6), title: r.meta!.title, category: r.meta!.category, version: r.meta!.version ?? 1, made: true }));
    const next = [...made, ...files.map(f => ({ id: f.id, title: f.title, category: f.category, version: f.version, item: f.item }))].map(l => ({ ...l, status: st.get(l.id) })).filter(l => l.status !== 'declined');
    fresh = true;
    if (JSON.stringify(next) !== JSON.stringify(looks)) { looks = next; try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* full */ } }
    subs.forEach(f => f());
  } catch { /* offline: the cached list stands */ } finally { busy = null; }
})());

export const useLooks = () => useSyncExternalStore(sub, () => looks);
export const lookOf = (c: Item, all: Look[]) => all.find(l => l.id === c.meta?.page) ?? all.find(l => l.item === c.id);

const kitSeen = (id: string): number => { try { return JSON.parse(localStorage.getItem('kit_seen') || '{}')[id] ?? 0; } catch { return 0; } };
export const lookNew = (c: Item, l?: Look) => !!l && (typeof c.meta?.seenV === 'number' ? c.meta.seenV < l.version : l.status !== 'kept' && kitSeen(l.id) < l.version);
/** How many new things a capsule holds: its look, plus artifacts added for him since he last opened it. */
export const newIn = (c: Item, items: Item[], all: Look[]) => {
  const since = String(c.meta?.seenAt ?? c.at);
  return (lookNew(c, lookOf(c, all)) ? 1 : 0) + items.filter(i => i.board === c.id && i.meta?.by === 'claude' && i.at > since).length;
};
/** Capsules tucked inside this one (they show here and not on Future's home). */
export const subCaps = (id: string, items: Item[]) => items.filter(i => i.board === id && i.id !== id && i.kind === 'future' && isCapsule(i) && !!i.meta?.sub && !i.meta?.arch);
/** The same count with everything tucked inside, so something new deep down still shows on the outside. */
export const newWithin = (c: Item, items: Item[], all: Look[], depth = 0): number => newIn(c, items, all) + (depth > 8 ? 0 : subCaps(c.id, items).reduce((n, k) => n + newWithin(k, items, all, depth + 1), 0));

/** Capsules shown on Future's home: every one that is not thrown away, and not marked as only living inside another. */
export const homeCaps = (items: Item[]) => {
  const byId = new Map(items.map(i => [i.id, i]));
  const gone = (i: Item): boolean => { let p: Item | undefined = i, n = 0; while (p && n++ < 20) { if (p.board === TRASH) return true; p = byId.get(parentOf(p)); } return false; };
  return items.filter(i => i.kind === 'future' && isCapsule(i) && !i.meta?.sub && i.board !== ARCH && !gone(i)).sort((a, b) => b.at.localeCompare(a.at));
};
export const isArchived = (c: Item) => !!c.meta?.arch;

/** Runs once for the whole app: keeps the list current, gives every new page a capsule of its own, and counts what is new for the tab. */
export const useFutureNew = (): number => {
  const uid = useCloudSession()?.user.id;
  const { items, synced, put } = useItems();
  const all = useLooks();
  useEffect(() => {
    if (!uid) return;
    void refreshLooks();
    const wake = () => { if (!document.hidden) void refreshLooks(); };
    document.addEventListener('visibilitychange', wake);
    return () => document.removeEventListener('visibilitychange', wake);
  }, [uid]);
  useEffect(() => {
    if (!synced || !fresh) return;
    const caps = items.filter(i => i.kind === 'future' && isCapsule(i)), used = caps.map(c => String(c.meta?.icon ?? ''));
    for (const l of all) {
      if (caps.some(c => c.meta?.page === l.id || c.id === l.item)) continue;
      const id = capsuleIdFor('page:' + l.id), icon = freeIcon(id, used); used.push(icon);
      put({ id, kind: 'future', day: new Date().toISOString().slice(0, 10), at: new Date().toISOString(), board: ROOT, title: l.title, body: '', meta: { capsule: true, page: l.id, cat: l.category, icon } });
    }
  }, [all, items, synced, put]);
  return useMemo(() => homeCaps(items).filter(c => !isArchived(c) && newWithin(c, items, all) > 0).length, [items, all]);
};
