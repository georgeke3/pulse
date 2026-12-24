import { useState } from 'react';
import type { Event } from '../types';
import { ActionBar } from './Actions';
import { useStimuli } from './stimuli';
import { RIM, durLabel } from './LogSheet';
import { CRIMSON, INK2, fmtMin, getCutoff, parseHM } from './skins';
import { loadOf } from './load';
import { isText } from './special';
import { Prose } from './Prose';

export const evStart = (e: Event) => parseHM(e.custom_data?.time);
/** Sort key: times before the day's cutoff (e.g. 1:30am) belong to the end of the day, not the start. */
export const evOrder = (e: Event) => { const m = evStart(e); return m === null ? null : m < getCutoff() * 60 ? m + 1440 : m; };
export const evDurH = (e: Event): number | null => (typeof e.custom_data?.durationH === 'number' ? e.custom_data.durationH : null);
const when = (e: Event) => {
  const s = evStart(e); if (s === null) return 'no time';
  const d = evDurH(e);
  return d ? `${fmtMin(s)} – ${fmtMin(s + d * 60)}` : fmtMin(s);
};
export const Art = ({ e, s }: { e: Event; s: number }) => {
  const src = useStimuli().art(e.type, e.category), [rim, fill] = RIM[e.type];
  return (
    <span style={{ width: s, height: s, borderRadius: '50%', flex: 'none', display: 'grid', placeItems: 'center', background: fill, boxShadow: `inset 0 0 0 1.5px ${rim}` }}>
      {src ? <img src={src} alt="" draggable={false} style={{ width: s * .84, height: s * .84 }} /> : <b style={{ color: rim }}>{e.category[0]}</b>}
    </span>
  );
};
/** Share of the day, or '' when the entry never had one saved (older logs): then no figure is drawn. */
const level = (e: Event) => (!isText(e.type) && loadOf(e) != null ? `${loadOf(e)}%` : '');
const inten = (e: Event) => `${e.type === 'sleep' ? 'quality' : 'intensity'} ${Math.round(e.objectiveIntensity)}`;

/** One logged instance: what, when, how long, how hard, with edit and delete. */
export const EventCard = ({ e, anchorLabel, onEdit, onDelete, onClose }: { e: Event; anchorLabel?: string; onEdit: () => void; onDelete: () => void; onClose: () => void }) => {
  const [sure, setSure] = useState(false);
  const rim = RIM[e.type][0], d = evDurH(e);
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="card-sheet" role="dialog" aria-label={`${e.category} instance`} style={{ maxHeight: 'calc(100% - 96px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 'none' }}>
          <Art e={e} s={56} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="caps" style={{ color: rim }}>{e.type === 'training' ? 'load' : e.type === 'recovery' ? 'rest' : e.type}</div>
            <div className="serif" style={{ fontSize: 26, lineHeight: 1.15 }}>{e.category}</div>
          </div>
          {level(e) && <div style={{ textAlign: 'right' }}><div className="serif" style={{ fontSize: 30, color: rim, lineHeight: 1 }}>{level(e)}</div><div className="caps" style={{ fontSize: 8.5, marginTop: 4 }}>of the day</div></div>}
        </div>
        <div className="it" style={{ fontSize: 17, marginTop: 14, flex: 'none' }}>{when(e)}</div>
        {!isText(e.type) && <div style={{ fontSize: 12.5, color: INK2, marginTop: 4, flex: 'none' }}>{[inten(e), anchorLabel ?? '', d ? durLabel(d) : ''].filter(Boolean).join(' · ')}</div>}
        {e.notes?.trim() && <Prose text={e.notes} copy style={{ marginTop: 12 }} />}
        <div style={{ display: 'flex', gap: 10, marginTop: 16, flex: 'none' }}>
          <button className="chip press" style={{ height: 48, flex: '0 0 26%' }} onClick={onClose}>Close</button>
          <button className="chip press" style={{ height: 48, flex: 1, color: sure ? '#fff' : CRIMSON, background: sure ? CRIMSON : 'rgba(255,255,255,.35)', boxShadow: sure ? 'none' : `inset 0 0 0 1px ${CRIMSON}66` }}
            onClick={() => (sure ? onDelete() : setSure(true))}>{sure ? 'Tap again to delete' : 'Delete'}</button>
          <button className="chip on press" style={{ height: 48, flex: 1.4, fontSize: 15 }} onClick={onEdit}>Edit</button>
        </div>
      </div>
    </>
  );
};

/** Everything logged today, newest hour last; tap a row to open it. */
export const TodayList = ({ events, title = 'Today', trash = [], onRestore, onOpen, onClose }: { events: Event[]; title?: string; trash?: Event[]; onRestore?: (id: string) => void; onOpen: (id: string) => void; onClose: () => void }) => {
  const sorted = [...events].sort((a, b) => (evOrder(a) ?? 1e4) - (evOrder(b) ?? 1e4));
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="card-sheet" style={{ maxHeight: '72%' }} role="dialog" aria-label="Today's instances">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', paddingBottom: 6 }}>
          <span className="serif" style={{ fontSize: 24 }}>{title}</span>
          <span className="caps">{events.length} logged</span>
        </div>
        <div style={{ overflowY: 'auto', WebkitOverflowScrolling: 'touch', minHeight: 0 }}>
          {sorted.length === 0 && <div className="it" style={{ color: INK2, padding: '18px 0', fontSize: 15 }}>Nothing yet. Tap a circle to log.</div>}
          {sorted.map(e => (
            <button key={e.id} className="irow press" onClick={() => onOpen(e.id)}>
              <Art e={e} s={40} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="serif" style={{ fontSize: 18, display: 'block' }}>{e.category}</span>
                <span style={{ fontSize: 12, color: INK2 }}>{when(e)}{!isText(e.type) ? ` · ${inten(e)}` : ''}</span>
                {e.notes?.trim() && <span className="it" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere', fontSize: 13.5, lineHeight: 1.35, color: '#3A4156', marginTop: 2 }}>{e.notes.trim()}</span>}
              </span>
              {level(e) && <span className="serif" style={{ fontSize: 20, color: RIM[e.type][0] }}>{level(e)}</span>}
              <span style={{ color: INK2, fontSize: 16 }}>›</span>
            </button>
          ))}
          {trash.length > 0 && onRestore && <>
            <div className="caps" style={{ margin: '16px 0 4px' }}>Recently removed</div>
            {trash.map(e => (
              <div key={e.id} className="irow" style={{ opacity: .75 }}>
                <Art e={e} s={32} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="serif" style={{ fontSize: 16, display: 'block' }}>{e.category}</span>
                  <span style={{ fontSize: 12, color: INK2 }}>{e.date} · {when(e)}</span>
                </span>
                <button className="chip press" style={{ height: 34, padding: '0 14px' }} onClick={() => onRestore(e.id)}>Restore</button>
              </div>
            ))}
          </>}
        </div>
        <div style={{ marginTop: 10 }}><ActionBar cancel="Close" h={46} flush onCancel={onClose} /></div>
      </div>
    </>
  );
};
