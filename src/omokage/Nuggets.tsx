// Nuggets: lines worth keeping, saved from chat into omokage_nuggets. Read-only here; tap one for its backstory and his own words.
import { useEffect, useState } from 'react';
import { cloud, useCloudSession } from '../cloudClient';
import { keepScroll } from './scrollKeep';
import { INK, INK2, SEPIA, fromDstr, todayStr } from './skins';

export interface Nugget { id: string; day: string; line: string; why: string; raw: string | null; motto: string | null }
const KEY = 'omokage_nuggets_v1';
const load = (): Nugget[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') as Nugget[]; } catch { return []; } };

export const useNuggets = () => {
  const uid = useCloudSession()?.user.id;
  const [list, setList] = useState<Nugget[]>(load);
  useEffect(() => {
    if (!cloud || !uid) return;
    const cl = cloud;
    let dead = false;
    const run = async () => {
      try {
        const r = (await cl.request('GET', 'omokage_nuggets', { query: { select: 'id,day,line,why,raw,motto', voided_at: 'is.null', order: 'day.desc,created_at.desc', limit: '500' } })) as Nugget[] | null;
        if (dead || !r) return;
        setList(r); try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* quota */ }
      } catch (e) { console.error('nuggets sync', e); }
    };
    void run();
    const wake = () => { if (!document.hidden) void run(); };
    document.addEventListener('visibilitychange', wake);
    return () => { dead = true; document.removeEventListener('visibilitychange', wake); };
  }, [uid]);
  return list;
};

const dayOf = (d: string) => fromDstr(d).toLocaleDateString('en', { month: 'short', day: 'numeric', ...(d.slice(0, 4) === todayStr().slice(0, 4) ? {} : { year: 'numeric' }) });

export const Nuggets = ({ list }: { list: Nugget[] }) => {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="screen" style={{ paddingBottom: 12, touchAction: 'pan-y' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 6 }}>
        <span className="it" style={{ fontSize: 20 }}>Nuggets</span>
        {list.length > 0 && <span className="caps">{list.length}</span>}
      </div>
      <div ref={keepScroll('past:n')} className="scroll grow" style={{ margin: '0 -24px', padding: '0 24px 16px' }}>
        {!list.length && <div className="it" style={{ fontSize: 17, color: INK2, padding: '24px 0' }}>None yet.</div>}
        {list.map(n => {
          const on = open === n.id;
          return (
            <button key={n.id} aria-expanded={on} onClick={() => setOpen(on ? null : n.id)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '16px 0', borderBottom: '1px solid rgba(43,50,71,.08)' }}>
              <span className="it" style={{ display: 'block', fontSize: 20, lineHeight: 1.35, color: INK, overflowWrap: 'anywhere' }}>{n.line}</span>
              <span style={{ display: 'block', fontSize: 12.5, color: SEPIA, marginTop: 6 }}>{dayOf(n.day)}{n.motto ? ' · motto' : ''}</span>
              {on && n.why.trim() && <span style={{ display: 'block', fontSize: 15, lineHeight: 1.55, color: '#3A4156', marginTop: 10, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{n.why.trim()}</span>}
              {on && n.raw?.trim() && <span className="it" style={{ display: 'block', fontSize: 15, lineHeight: 1.55, color: INK2, marginTop: 10, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>“{n.raw.trim()}”</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};
