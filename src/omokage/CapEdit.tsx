// A capsule's name, icon and group (and a date for a quest). The same sheet names a new one in the sorter.
import { useState } from 'react';
import { CAP_ICONS, PAPER, artUrl } from './capIcons';
import { GROUPS, type Group } from './cats';
import { Half } from './Half';
import { Mic } from './Mic';
import { haptic } from './haptics';
import { INK, INK2 } from './skins';

export interface CapInfo { name: string; icon: string; group: Group; when?: string }
export const CapEdit = ({ v, dates, onSave, onClose }: { v: CapInfo; dates?: boolean; onSave: (c: CapInfo) => void; onClose: () => void }) => {
  const [c, setC] = useState(v);
  const icons = [v.icon, ...CAP_ICONS.filter(n => n !== v.icon)];
  return (
    <Half mode="future" label="Capsule" onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); haptic(8); onSave({ ...c, name: c.name.trim() }); }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px' }}>
          <input value={c.name} onChange={e => setC({ ...c, name: e.target.value })} placeholder="Name it" aria-label="Capsule name" enterKeyHint="done"
            style={{ flex: 1, minWidth: 0, border: 0, borderBottom: '1px solid rgba(43,50,71,.2)', background: 'transparent', outline: 'none', fontFamily: 'var(--serif)', fontSize: 23, padding: '4px 0 8px', color: INK, borderRadius: 0 }} />
          <Mic size={42} onText={t => setC(x => ({ ...x, name: (x.name ? x.name + ' ' : '') + t.replace(/[.\s]+$/, '') }))} />
        </div>
        <div className="scroll" style={{ display: 'grid', gridTemplateRows: 'repeat(2, 58px)', gridAutoFlow: 'column', gridAutoColumns: 58, gap: 8, overflowX: 'auto', padding: '18px 20px 4px' }}>
          {icons.map(n => <button key={n} type="button" className="press" aria-label={n.replace(/^(cat|ic)-/, '').replace(/-/g, ' ')} aria-pressed={c.icon === n} onClick={() => { haptic(4); setC({ ...c, icon: n }); }}
            style={{ width: 58, height: 58, borderRadius: '50%', display: 'grid', placeItems: 'center', background: PAPER[c.group], boxShadow: c.icon === n ? 'inset 0 0 0 2px #C8A15A' : 'inset 0 0 0 1px rgba(43,50,71,.05)' }}><img src={artUrl(n)} alt="" draggable={false} style={{ width: 44, height: 44, objectFit: 'contain' }} /></button>)}
        </div>
        <div style={{ display: 'flex', gap: 10, padding: '14px 20px 0', alignItems: 'center' }}>
          <div style={{ flex: 1, display: 'flex', padding: 4, borderRadius: 24, background: 'rgba(43,50,71,.07)' }}>
            {GROUPS.map(g => <button key={g.k} type="button" aria-pressed={c.group === g.k} onClick={() => { haptic(4); setC({ ...c, group: g.k }); }} className="serif" style={{ flex: 1, height: 40, borderRadius: 20, fontSize: 16, background: c.group === g.k ? '#fff' : 'none', color: c.group === g.k ? INK : INK2 }}>{g.label}</button>)}
          </div>
          {dates && c.group === 'q' && <label className="chip press" style={{ height: 44, position: 'relative', overflow: 'hidden', flex: 'none' }}>
            {c.when ? new Date(c.when + 'T12:00').toLocaleDateString('en', { month: 'short', day: 'numeric' }) : 'date'}
            <input type="date" value={c.when ?? ''} onChange={e => setC({ ...c, when: e.target.value })} aria-label="Date" style={{ position: 'absolute', inset: 0, opacity: 0 }} />
          </label>}
        </div>
        <div style={{ padding: '14px 20px 0' }}><button type="submit" className="chip on press" style={{ width: '100%', height: 52, fontSize: 16 }}>Done</button></div>
      </form>
    </Half>
  );
};
