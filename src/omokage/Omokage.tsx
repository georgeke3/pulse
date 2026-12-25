import { useEffect, useRef, useState } from 'react';
import { Atmos, Glyph } from './Art';
import { Future } from './Future';
import { haptic } from './haptics';
import { Home } from './Home';
import { World } from './world/World';
import { ItemsProvider, useItems } from './items';
import { RhythmProvider } from './rhythm';
import { Past } from './Past';
import { Present } from './Present';
import { StimuliProvider } from './stimuli';
import { PulseFlow } from './Pulse';
import { DayCheck } from './DayCheck';
import { HdrSlot, Trail } from './Trail';
import { TodoTray } from './TodoTray';
import { Now } from './Now';
import { useAutoRead } from './Review';
import { ThreadsProvider } from './threads';
import { Typing } from './Typing';
import { GROUND, INK2, dayNow, fromDstr, todayStr, type Mode } from './skins';
import { Settings } from './Settings';
import { BalanceSheet, PulseTrendSheet } from './Balance';
import { NavBar } from './NavBar';
import { nav, useNavInfo, useNavState } from './nav';
import { useApp } from '../store';
import { refreshSub, useBadge } from './reminders';
import { preloadCurated } from './Curated';
import { useFutureNew } from './looks';
import { useTodayLeft } from './dayTodos';
import { reviewDue, useProposals } from './threads';
import { useAsk } from './questions';
import { isPulseDay } from './daily';
import './omokage.css';

const TABS: { m: Mode; label: string }[] = [{ m: 'home', label: 'Home' }, { m: 'past', label: 'Past' }, { m: 'present', label: 'Present' }, { m: 'future', label: 'Future' }];
// Every painted asset is decoded up front, so no tab pops its pictures in late the first time it opens.
const ART = import.meta.glob('./assets/*.png', { eager: true, import: 'default' }) as Record<string, string>;
const warmArt = () => Object.values(ART).forEach(src => { const im = new Image(); im.src = src; void im.decode?.().catch(() => undefined); });


const Inner = () => {
  const { items, remove } = useItems();
  const { state, updateDayNote } = useApp();
  const [mode] = useNavState<Mode>('mode', 'home');
  // Present normally shows today; Home can open it on an earlier day (cleared whenever you leave Present)
  const [pday, setPday] = useNavState<string | null>('present.pday', null, 'replace');
  const day = pday ?? todayStr();
  // "Dump the day" used to save a loose Past entry. It is the day's summary now (the day note, synced with the day):
  // fold any old dumps into their day's note once, then drop them.
  useEffect(() => {
    const old = items.filter(i => i.kind === 'past' && i.meta?.dump);
    for (const i of old) {
      const cur = state.days[i.day]?.note?.trim() ?? '';
      if (!cur.includes(i.body.trim())) updateDayNote(i.day, cur ? `${cur}\n\n${i.body.trim()}` : i.body.trim());
      remove(i.id);
    }
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { warmArt(); }, []);
  useBadge();
  useAutoRead();
  const nq = state.config.daily_questions.length;
  // what each tab is holding for him: things to look at in Past, what is left today in Present, capsules with something new in Future
  const { open: props } = useProposals(), { open: ask } = useAsk(), left = useTodayLeft(), fresh = useFutureNew(), td = state.days[todayStr()];
  const waiting: Record<Mode, number> = { home: 0, past: (reviewDue(props) ? props.length : 0) + (ask ? 1 : 0), present: left + (isPulseDay(todayStr()) && Object.keys(td?.answers ?? {}).length < nq ? 1 : 0), future: fresh };
  useEffect(() => { if (mode === 'future') preloadCurated(); }, [mode]);
  const [pulse, setPulse] = useNavState<{ day?: string } | null>('app.pulse', null);
  const [settings, setSettings] = useNavState('app.settings', false);
  const [balance, setBalance] = useNavState('app.balance', false);
  const [trend, setTrend] = useNavState('app.pulsetrend', false);
  const [tick, setTick] = useState(0);
  // keep the reminder service's copy of this device current (time zone, day cutoff)
  useEffect(() => { void refreshSub(nq).catch(() => undefined); }, [nq, tick]);
  const [dump, setDump] = useNavState('app.dump', false);
  const [pview, setPview] = useNavState<'now' | 'circles'>('present.view', 'now');
  // jump to a place with its state preset (a day's full page, an answer, a pin…); ‹ returns here exactly
  const go = (m: Mode, patch?: Record<string, unknown>) => { haptic(6); nav.go(m, patch); };
  const now = dayNow();
  // paint the page itself in the mode's ground, so nothing behind the app can ever show as a band
  useEffect(() => { document.documentElement.style.background = GROUND[mode]; document.body.style.background = GROUND[mode]; }, [mode]);
  // iOS home-screen apps shrink the viewport the first time the keyboard opens and never give it back
  // (bottom bar floats ~59pt high over a dead band). Toggling display on the full-height shell after the
  // keyboard closes makes WebKit re-measure. Only fires when the viewport is actually stuck small.
  const shell = useRef<HTMLDivElement>(null);
  // Installed iOS apps sometimes come back with a viewport ~60pt short (after a reload, or after the keyboard). Fixed
  // and 100dvh layouts then float the tab bar over a dead band. In the installed app, size the shell from the
  // screen itself instead, and pin the tab bar inside it, so a short viewport can't move anything.
  const standalone = typeof navigator !== 'undefined' && ((navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches);
  const [fullH, setFullH] = useState<number | null>(null);
  useEffect(() => {
    if (!standalone) return;
    const f = () => setFullH(window.innerHeight > window.innerWidth ? Math.max(window.innerHeight, window.screen.height, window.screen.width) : null);
    f();
    ['resize', 'orientationchange', 'pageshow', 'focusout'].forEach(ev => window.addEventListener(ev, f));
    document.addEventListener('visibilitychange', f);
    return () => { ['resize', 'orientationchange', 'pageshow', 'focusout'].forEach(ev => window.removeEventListener(ev, f)); document.removeEventListener('visibilitychange', f); };
  }, [standalone]);
  useEffect(() => {
    let maxVH = window.innerHeight;
    const onResize = () => { maxVH = Math.max(maxVH, window.innerHeight); };
    const heal = () => {
      const el = shell.current; if (!el) return;
      const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
      if (typing || maxVH - window.innerHeight <= 4) return;
      el.style.display = 'none'; void el.offsetHeight; el.style.display = '';
    };
    const onBlur = () => { setTimeout(heal, 150); setTimeout(heal, 600); };
    window.addEventListener('resize', onResize);
    document.addEventListener('focusout', onBlur);
    document.addEventListener('visibilitychange', onBlur);
    return () => { window.removeEventListener('resize', onResize); document.removeEventListener('focusout', onBlur); document.removeEventListener('visibilitychange', onBlur); };
  }, []);
  const ni = useNavInfo();
  // left-edge swipe = ‹ (native touch events, so scrolling children can't cancel it)
  const backOk = useRef(false); backOk.current = ni.showBack;
  useEffect(() => {
    let s: { x: number; y: number } | null = null;
    const down = (e: TouchEvent) => { const t = e.touches[0]; s = t && t.clientX < 28 ? { x: t.clientX, y: t.clientY } : null; };
    const up = (e: TouchEvent) => { const t = e.changedTouches[0]; const a = s; s = null; if (!a || !t || !backOk.current) return; const dx = t.clientX - a.x, dy = t.clientY - a.y; if (dx > 64 && dx > Math.abs(dy) * 1.5) { haptic(6); nav.back(); } };
    document.addEventListener('touchstart', down, { passive: true }); document.addEventListener('touchend', up, { passive: true });
    return () => { document.removeEventListener('touchstart', down); document.removeEventListener('touchend', up); };
  }, []);
  const sub: Record<Mode, string> = {
    home: '', past: 'what was', future: 'what may be',
    present: pday ? `${fromDstr(pday).toLocaleDateString('en', { weekday: 'long' })}, looking back` : pview === 'circles' ? `${now.toLocaleDateString('en', { weekday: 'long' })}, the day so far` : now.toLocaleDateString('en', { weekday: 'long' }).toLowerCase(),
  };

  return (
    <div className="omk" data-mode={mode} ref={shell} style={fullH ? { height: fullH, ['--bot' as string]: 'max(env(safe-area-inset-bottom), 28px)' } : undefined} data-pinned={fullH ? '1' : undefined}>
      <Atmos mode={mode} />
      <NavBar />
      <header className="top" style={{ paddingTop: 'calc(var(--top) + 46px)', minHeight: 'calc(var(--top) + 90px)' }}>
        {mode === 'home'
          ? <span style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}><span className="t">Omokage</span><button className="press" onClick={() => { haptic(6); setSettings(true); }} aria-label="Settings" style={{ fontSize: 13, color: INK2, letterSpacing: '.08em', padding: '8px 10px 8px 0', whiteSpace: 'nowrap' }}>面影</button></span>
          : <span className="t">{mode[0].toUpperCase() + mode.slice(1)}</span>}
        {mode === 'home' ? <span id="omk-hdr" className="s" style={{ display: 'flex', gap: 11, alignItems: 'baseline', paddingBottom: 0, whiteSpace: 'nowrap' }} /> : <span className="s">{sub[mode]}</span>}
      </header>
      <main className="body" key={mode + tick}>
        {mode === 'home' && <HomeTab go={go} onPulse={d => setPulse({ day: d })} onBalance={() => setBalance(true)} />}
        {mode === 'past' && <Past />}
        {mode === 'present' && !pday && pview === 'now' && <Now onPulse={() => setPulse({})} onCircles={() => setPview('circles')} />}
        {mode === 'present' && (pday || pview === 'circles') && <Present day={day} onExitDay={() => setPday(null)} onDump={() => setDump(true)} onPulse={() => setPulse({})} onBalance={() => setBalance(true)} />}
        {mode === 'future' && <Future />}
      </main>
      <nav className="tabs">
        {TABS.map(t => (
          <button key={t.m} className={`tab ${mode === t.m ? 'on' : ''}`} onClick={() => { if (mode !== t.m) haptic(6); nav.tab(t.m); }} aria-current={mode === t.m ? 'page' : undefined}>
            <span className="ic">{waiting[t.m] > 0 && <span className="moon" aria-label={`${waiting[t.m]} waiting`}><b>{waiting[t.m] > 99 ? '99' : waiting[t.m]}</b></span>}<Glyph mode={t.m} on={mode === t.m} /></span>{t.label}
          </button>
        ))}
      </nav>
      {balance && <BalanceSheet onClose={() => setBalance(false)} onTrend={() => setTrend(true)} />}
      {trend && <PulseTrendSheet onClose={() => setTrend(false)} />}
      {settings && <Settings onClose={() => setSettings(false)} onChanged={() => setTick(t => t + 1)} />}
      {pulse && <PulseFlow day={pulse.day ?? (mode === 'present' ? day : undefined)} onClose={() => setPulse(null)} />}
      {dump && <Typing mode="present" label={`present · ${state.days[day]?.note?.trim() ? 'the day, told' : 'dump the day'}`} initialText={state.days[day]?.note ?? ''} aside={state.days[day]?.note?.trim() ? <DayCheck day={day} flush /> : undefined}
        prompt={state.days[day]?.note?.trim() ? 'The day so far. Change anything, add the rest.' : 'Say it however it comes. Dictation works too.'} placeholder="Rough meeting at two, a nap, a walk with Mila…"
        onCancel={() => setDump(false)} onSave={t => { updateDayNote(day, t); setDump(false); }} />}
    </div>
  );
};

/** Home is the trail; "days" flips to the calendar and day pages (and back). */
const HomeTab = ({ go, onPulse, onBalance }: { go: (m: Mode, patch?: Record<string, unknown>) => void; onPulse: (day?: string) => void; onBalance: () => void }) => {
  const [view, setView] = useNavState<'trail' | 'days' | 'world'>('home.view', 'trail');
  const toDay = (d: string) => nav.go('home', { 'home.view': 'days', 'home.full': d });
  const hdr: React.CSSProperties = { fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 13, color: INK2, padding: '8px 0', minHeight: 36 };
  // the world is the same trail as a land to fly through; the app always opens on the flat one, which is instant
  if (view === 'world') return <div className="screen" style={{ padding: 0 }}>
    <HdrSlot><button className="press" style={hdr} onClick={() => { haptic(6); setView('trail', 'replace'); }}>trail</button><button className="press" style={hdr} onClick={() => { haptic(6); setView('days', 'replace'); }}>days</button></HdrSlot>
    <World onBack={() => setView('trail', 'replace')} onDay={toDay} /><TodoTray go={go} onPulse={onPulse} />
  </div>;
  // a day opened from the trail is one history step, so ‹ lands back on the trail, not on the calendar
  if (view === 'trail') return <div className="screen" style={{ padding: 0 }}><Trail onDays={() => setView('days', 'replace')} onFly={() => setView('world', 'replace')} onDay={toDay} /><TodoTray go={go} onPulse={onPulse} /></div>;
  return <>
    <HdrSlot><button className="press" onClick={() => { haptic(6); setView('trail', 'replace'); }} style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 13, color: INK2, padding: '8px 0', minHeight: 36 }}>trail</button></HdrSlot>
    <Home go={go} onPulse={onPulse} onBalance={onBalance} />
  </>;
};

export const Omokage = () => <ItemsProvider><ThreadsProvider><RhythmProvider><StimuliProvider><Inner /></StimuliProvider></RhythmProvider></ThreadsProvider></ItemsProvider>;
