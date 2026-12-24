// The trail as a world (Home › fly). The engine is a separate download, fetched the first time this opens. A built world is kept for a
// minute and a half after you leave, so going into a chapter and back is instant, then its memory is handed back.
import { useEffect, useMemo, useRef, useState } from 'react';
import { cloud, useCloudSession } from '../../cloudClient';
import { haptic } from '../haptics';
import { useNavState } from '../nav';
import { INK2, todayStr } from '../skins';
import { useThreads } from '../threads';
import { build, ds } from '../trailModel';
import { TrailSheet, type Pick } from '../TrailSheet';
import type { World as Engine, WorldConfig, WorldRow } from './engine';

const CKEY = 'omk_world_cfg_v1', KEEP = 90_000;
const local = (): WorldConfig | null => { try { return JSON.parse(localStorage.getItem(CKEY) || 'null') as WorldConfig | null; } catch { return null; } };
/** What stands for what: one private row, kept on the phone. */
const fetchCfg = async (): Promise<WorldConfig | null> => {
  if (!cloud) return null;
  const got = (await cloud.request('GET', 'omokage_curator', { query: { select: 'data', path: 'eq.world/config', limit: '1' } })) as { data: WorldConfig }[] | null;
  const c = got?.[0]?.data ?? null; if (c) try { localStorage.setItem(CKEY, JSON.stringify(c)); } catch { /* full */ }
  return c;
};

let kept: { key: string; w: Engine } | null = null, lastDay = '', timer = 0;
const drop = () => { if (kept) { lastDay = kept.w.at(); kept.w.dispose(); kept = null; } };

export const World = ({ onBack, onDay }: { onBack: () => void; onDay: (d: string) => void }) => {
  const { live } = useThreads();
  const uid = useCloudSession()?.user.id;
  const today = todayStr(), model = useMemo(() => build(live, today, []), [live, today]);
  const [pick, setPick] = useNavState<Pick | null>('home.pick', null, 'replace');
  const [cfg, setCfg] = useState<WorldConfig | null>(local);
  const [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef({ onBack, onDay }); cb.current = { onBack, onDay };

  useEffect(() => {
    let dead = false;
    fetchCfg().then(c => { if (!dead) setCfg(o => (c && JSON.stringify(c) !== JSON.stringify(o) ? c : o ?? {})); }).catch(() => { if (!dead) setCfg(o => o ?? {}); });
    return () => { dead = true; };
  }, [uid]);

  const rows = useMemo<WorldRow[]>(() => live.filter(r => r.kind !== 'arc' && r.kind !== 'thread').map(r => ({ id: r.id, kind: r.kind, parent: r.parent, name: r.name, short: r.short, a: r.a, b: r.b, w: r.w, tone: r.tone })), [live]);
  const key = cfg ? JSON.stringify([today, rows, cfg]) : '';
  useEffect(() => {
    if (!key || !cfg) return;
    let dead = false, w: Engine | null = null;
    window.clearTimeout(timer);
    const show = (e: Engine) => {
      w = e; box.current!.appendChild(e.el);
      e.start({ onRow: id => { haptic(8); setPick({ kind: 'row', id }); }, onDay: d => { haptic(8); cb.current.onDay(d); }, onLost: () => { drop(); cb.current.onBack(); } });
      setReady(true);
    };
    void (async () => {
      if (kept?.key === key) return show(kept.w);
      setReady(false); drop();
      const { createWorld } = await import('./engine');
      await new Promise(r => setTimeout(r, 30));
      if (dead) return;
      const e = await createWorld(rows, cfg, today, lastDay || undefined);
      if (dead) { e?.dispose(); return; }
      if (!e) { cb.current.onBack(); return; }                              // no 3D on this phone: the flat trail
      kept = { key, w: e }; show(e);
    })().catch(err => { console.error('world', err); if (!dead) cb.current.onBack(); });
    return () => { dead = true; if (w) { w.stop(); w.el.remove(); } window.clearTimeout(timer); timer = window.setTimeout(drop, KEEP); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{ position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden' }}>
      <div ref={box} style={{ position: 'absolute', inset: 0, opacity: ready ? 1 : 0, transition: 'opacity .5s' }} />
      {!ready && <div className="it" role="status" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 16, color: INK2 }}>drawing the land…</div>}
      {pick && <TrailSheet pick={pick} model={model} onClose={() => setPick(null)} onPick={setPick} onFly={a => { setPick(null); kept?.w.goTo(ds(a)); }} onDay={onDay} />}
    </div>
  );
};
