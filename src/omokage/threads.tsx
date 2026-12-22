// The trail's model (claude/threads-model-01): arcs > chapters > threads, plus spikes and destinations (omokage_threads),
// and the reader's suggestions waiting for review (omokage_proposals). Both are small tables kept on the phone and synced:
// the phone copy shows at once, the server copy is pulled on sign-in and whenever the app comes back to the front.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cloud, useCloudSession } from '../cloudClient';

export type TKind = 'arc' | 'chapter' | 'thread' | 'spike' | 'dest';
export interface Reading { d: string; w: number; t: number }
export interface Quote { d: string; t: string }
export interface TRow {
  id: string; kind: TKind; parent?: string | null; name: string; short?: string | null;
  a?: string | null; b?: string | null;            // yyyy-mm-dd; b null while ongoing
  w: number; tone: number;                         // weight 0..3, tone -1 draining .. 1 fueling
  readings: Reading[]; quotes: Quote[]; rem: boolean; ord: number; quiet?: boolean; voided_at?: string | null; updated_at?: string;
}
export type PKind = 'new' | 'change' | 'end' | 'question';
export type PStatus = 'open' | 'accepted' | 'edited' | 'dismissed' | 'auto';
export interface Proposal {
  id: string; run?: string | null; kind: PKind; target?: string | null; payload: Record<string, any>;
  weight: number; why: string; status: PStatus; answer?: string | null; created_at: string; resolved_at?: string | null;
}

interface Store<T> { rows: T[]; put: (r: T | T[]) => void; patch: (id: string, p: Partial<T>) => void; refresh: () => void }

const synced = <T extends { id: string }>(table: string, key: string, order: string) => {
  const C = createContext<Store<T> | null>(null);
  const load = (): T[] => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
  const Provider = ({ children }: { children: ReactNode }) => {
    const [rows, setRows] = useState<T[]>(load);
    const ref = useRef(rows); ref.current = rows;
    const uid = useCloudSession()?.user.id;
    const [tick, setTick] = useState(0);
    useEffect(() => { try { localStorage.setItem(key, JSON.stringify(rows)); } catch { /* quota */ } }, [rows]);
    const send = useCallback((list: T[]) => {
      if (!cloud || !uid || !list.length) return;
      cloud.request('POST', table, { query: { on_conflict: 'user_id,id' }, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: list.map(r => ({ ...r, user_id: uid })) })
        .catch(e => console.error(table, e));
    }, [uid]);
    useEffect(() => {
      if (!cloud || !uid) return;
      const cl = cloud; let dead = false;
      const run = async () => {
        try {
          const got = ((await cl.request('GET', table, { query: { select: '*', order, limit: '5000' } })) as any[] | null) ?? [];
          if (dead) return;
          const server = got.map(({ user_id: _u, ...r }) => r as unknown as T), ids = new Set(server.map(r => r.id));
          const local = ref.current.filter(r => !ids.has(r.id));
          if (local.length) send(local);
          setRows([...server, ...local]);
        } catch (e) { console.error(table, 'sync', e); }
      };
      void run();
      const wake = () => { if (!document.hidden) void run(); };
      document.addEventListener('visibilitychange', wake);
      return () => { dead = true; document.removeEventListener('visibilitychange', wake); };
    }, [uid, tick, send]);
    const put = useCallback((r: T | T[]) => {
      const list = Array.isArray(r) ? r : [r], m = new Map(list.map(x => [x.id, x]));
      ref.current = [...ref.current.filter(x => !m.has(x.id)), ...list];
      setRows(ref.current); send(list);
    }, [send]);
    const patch = useCallback((id: string, p: Partial<T>) => {
      const cur = ref.current.find(x => x.id === id); if (!cur) return;
      put({ ...cur, ...p });
    }, [put]);
    const refresh = useCallback(() => setTick(t => t + 1), []);
    const v = useMemo(() => ({ rows, put, patch, refresh }), [rows, put, patch, refresh]);
    return <C.Provider value={v}>{children}</C.Provider>;
  };
  const use = () => { const c = useContext(C); if (!c) throw new Error(`${table} provider missing`); return c; };
  return { Provider, use };
};

const T = synced<TRow>('omokage_threads', 'omokage_threads_v1', 'ord.asc');
const P = synced<Proposal>('omokage_proposals', 'omokage_proposals_v1', 'created_at.desc');
export const ThreadsProvider = ({ children }: { children: ReactNode }) => <T.Provider><P.Provider>{children}</P.Provider></T.Provider>;
export const useThreads = () => {
  const s = T.use();
  const live = useMemo(() => s.rows.filter(r => !r.voided_at), [s.rows]);
  return { ...s, live };
};
export const useProposals = () => {
  const s = P.use();
  const open = useMemo(() => s.rows.filter(p => p.status === 'open').sort((a, b) => b.weight - a.weight || b.created_at.localeCompare(a.created_at)), [s.rows]);
  return { ...s, open };
};

/** Review is worth a nudge once enough has piled up, or once anything has waited ten days. */
export const REVIEW_AT = 6;
export const reviewDue = (open: Proposal[], now = Date.now()) =>
  open.reduce((a, p) => a + p.weight, 0) >= REVIEW_AT || open.some(p => now - Date.parse(p.created_at) > 10 * 864e5);

export const newId = (pre: string) => `${pre}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
