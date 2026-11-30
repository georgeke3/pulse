import { useState, useRef, useMemo, useEffect } from 'react';
import { 
  format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, startOfWeek, endOfWeek, isSameMonth, addMonths, subMonths, addDays, subDays, startOfDay, parseISO 
} from 'date-fns';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';
import { 
  ClipboardList, Plus, ChevronLeft, ChevronRight, X, Sparkles, Calendar,
  Briefcase, Heart, Users, UsersRound, Zap, CheckSquare, Wallet, 
  Footprints, Moon, Brain, Eye, Palette, Gamepad2, BookOpen, HelpCircle, 
  Library, Edit2, Check, Settings as SettingsIcon, Download, Upload, Coffee, Trophy, Home, Activity, Copy
} from 'lucide-react';
import { useApp } from './store';
import { buildBackup, copyText, describeCounts, shareOrDownloadBackup } from './backup';
import type { BuiltBackup } from './backup';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Event, Duration, EventType } from './types';
import { MorningView } from './Morning';
import { FocusView } from './Focus';
import { InsightsView } from './Insights';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const CATEGORY_ICONS: Record<string, any> = {
  // Training
  "Work": Briefcase,
  "Nucleus": Heart,
  "Family": Users,
  "Friends": UsersRound,
  "Chaos": Zap,
  "Baseline": CheckSquare,
  "Finances": Wallet,
  // Recovery
  "Walk": Footprints,
  "Nap": Moon,
  "Meditation": Brain,
  "Presence check": Eye,
  "Creative": Palette,
  "Fun": Gamepad2,
  "Journaling": BookOpen,
  "Focus Time": Brain,
  // Wins
  "Win": Trophy,
};

const getIcon = (category: string) => {
  return CATEGORY_ICONS[category] || HelpCircle;
};

const MorningLaunchPad = ({ onTrigger }: { onTrigger: (v: 'morning' | 'focus') => void }) => {
  const { state } = useApp();
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const isComplete = state.days[todayStr]?.events.some(e => e.custom_data?.morning_routine === true);

  return (
    <div className="bg-gray-900 rounded-[2.5rem] p-6 shadow-2xl border border-gray-800 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Sparkles size={16} className="text-purple-400" />
        <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">Daily Activation</h2>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button 
          onClick={() => onTrigger('morning')}
          className={cn(
            "flex flex-col items-center justify-center p-4 rounded-3xl border active:scale-95 transition-all group relative",
            isComplete ? "bg-gray-800/50 border-gray-800" : "bg-gray-800 border-gray-700"
          )}
        >
          {!isComplete && (
            <div className="absolute top-3 right-3 w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse shadow-lg shadow-purple-900" />
          )}
          <div className={cn(
            "w-10 h-10 rounded-2xl flex items-center justify-center mb-3 transition-transform",
            isComplete ? "bg-green-600/20 text-green-500" : "bg-purple-600 text-white group-hover:scale-110"
          )}>
            {isComplete ? <Check size={20} strokeWidth={3} /> : <Coffee size={20} strokeWidth={3} />}
          </div>
          <span className={cn(
            "text-[10px] font-black uppercase tracking-widest",
            isComplete ? "text-gray-500" : "text-gray-100"
          )}>{isComplete ? 'Morning Done' : 'Morning Ritual'}</span>
        </button>
        <button 
          onClick={() => onTrigger('focus')}
          className="flex flex-col items-center justify-center p-4 bg-gray-800 border-gray-700 rounded-3xl border active:scale-95 transition-all group"
        >
          <div className="w-10 h-10 rounded-2xl bg-gray-700 text-white flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <Zap size={20} className="text-gray-100" fill="currentColor" />
          </div>
          <span className="text-[10px] font-black text-gray-100 uppercase tracking-widest">Focus</span>
        </button>
      </div>
    </div>
  );
};

// --- Components ---

const CalendarView = ({ onSelectDate, onOpenModule }: { onSelectDate: (date: Date) => void, onOpenModule: (v: 'morning' | 'focus') => void }) => {
  const { state, getBanisterScore, getBanisterDetails, updateEvent, deleteEvent, moveEvent } = useApp();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [inspectedEvent, setInspectedEvent] = useState<{ event: Event, dateStr: string } | null>(null);
  const [calendarMode, setCalendarMode] = useState<'readiness' | 'streaks'>('readiness');
  const [activeStreak, setActiveStreak] = useState<string>(state.streakCategories[0] || '');
  const touchStart = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const distance = e.changedTouches[0].clientX - touchStart.current;
    if (distance > 100) setCurrentMonth(subMonths(currentMonth, 1));
    if (distance < -100) setCurrentMonth(addMonths(currentMonth, 1));
    touchStart.current = null;
  };
  
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const goToToday = () => {
    setCurrentMonth(new Date());
  };

  const allStreakStats = useMemo(() => {
    const now = new Date();
    
    return state.streakCategories.map(category => {
      let current = 0;
      let daysWithEvent30 = 0;
      let broken = false;
      let currentGap = 0;

      // Current Streak & 30d stats
      for (let i = 0; i < 365; i++) {
        const d = subDays(now, i);
        const dStr = format(d, 'yyyy-MM-dd');
        const hasEvent = state.days[dStr]?.events.some(e => e.streakCategory === category);
        
        if (i < 30 && hasEvent) daysWithEvent30++;

        if (!broken) {
          if (hasEvent) {
            current++;
            currentGap = 0;
          } else if (i > 0) { // Allow today to be empty if it's still early
            currentGap++;
            if (currentGap > 0) broken = true; 
          }
        }
      }

      // Bounce back check (last 30 days)
      let tempGap = 0;
      let resilient = true;
      for (let i = 0; i < 30; i++) {
        const d = subDays(now, i);
        const dStr = format(d, 'yyyy-MM-dd');
        const hasEvent = state.days[dStr]?.events.some(e => e.streakCategory === category);
        if (hasEvent) {
          tempGap = 0;
        } else {
          tempGap++;
          if (tempGap > 2) resilient = false;
        }
      }

      return {
        category,
        current,
        completion30d: Math.round((daysWithEvent30 / 30) * 100),
        resilient
      };
    });
  }, [state.streakCategories, state.days]);

  const winData = useMemo(() => {
    const end = new Date();
    const start = subDays(end, 14);
    const interval = eachDayOfInterval({ start, end });
    return interval.map(d => {
      const dStr = format(d, 'yyyy-MM-dd');
      const wins = state.days[dStr]?.events.filter(e => e.type === 'win').length || 0;
      return {
        date: format(d, 'MMM d'),
        wins
      };
    });
  }, [state.days]);

  const readinessTimeline = useMemo(() => {
    const now = startOfDay(new Date());
    const timelineStart = subDays(now, 7);
    const timelineEnd = addDays(now, 14);
    const timelineDays = eachDayOfInterval({ start: timelineStart, end: timelineEnd });

    return timelineDays.map(date => {
      const dStr = format(date, 'yyyy-MM-dd');
      const score = getBanisterScore(date);
      return {
        date: format(date, 'MMM d'),
        isFuture: date > now,
        isToday: dStr === format(now, 'yyyy-MM-dd'),
        hasExpected: state.days[dStr]?.events.some(e => e.isExpected),
        value: score
      };
    });
  }, [state.days, getBanisterScore]);

  return (
    <div className="p-6 bg-white min-h-screen">
      <header className="mb-8 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Omokage</h1>
            <p className="text-gray-500 font-medium">{format(currentMonth, 'MMMM yyyy')}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 bg-gray-50 rounded-xl active:scale-90 transition-all"><ChevronLeft size={20}/></button>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 bg-gray-50 rounded-xl active:scale-90 transition-all"><ChevronRight size={20}/></button>
          </div>
        </div>

        <MorningLaunchPad onTrigger={onOpenModule} />

        <div className="flex justify-between items-center">
          {!isSameMonth(currentMonth, new Date()) && (
            <button 
              onClick={goToToday}
              className="text-[10px] font-black uppercase tracking-widest text-purple-600 bg-purple-50 px-2 py-1 rounded-md"
            >
              Today
            </button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          <button 
            onClick={() => setCalendarMode('readiness')}
            className={cn(
              "px-3 py-1.5 rounded-xl text-[8px] font-black uppercase tracking-widest border-2 transition-all whitespace-nowrap",
              calendarMode === 'readiness' ? "bg-gray-900 border-gray-900 text-white shadow-md" : "bg-white text-gray-400 border-gray-50"
            )}
          >
            Readiness
          </button>
          {state.streakCategories.map(sc => (
            <button
              key={sc}
              onClick={() => { setCalendarMode('streaks'); setActiveStreak(sc); }}
              className={cn(
                "px-3 py-1.5 rounded-xl text-[8px] font-black uppercase tracking-widest border-2 transition-all whitespace-nowrap",
                calendarMode === 'streaks' && activeStreak === sc ? "bg-purple-600 border-purple-600 text-white shadow-md" : "bg-white text-gray-400 border-gray-50"
              )}
            >
              {sc}
            </button>
          ))}
        </div>
      </header>

      <div 
        className="grid grid-cols-7 gap-y-4 gap-x-2"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => (
          <div key={d} className="text-center text-[10px] font-black text-gray-400 uppercase tracking-widest pb-2">{d}</div>
        ))}
        {days.map(day => {
          const score = getBanisterScore(day);
          const isCurrentMonth = isSameMonth(day, currentMonth);
          const isTodayDay = isToday(day);
          const dayStr = format(day, 'yyyy-MM-dd');
          const dayData = state.days[dayStr];
          const hasExpected = dayData?.events.some(e => e.isExpected);
          
          const dailyDelta = dayData?.events.reduce((acc, e) => {
            const val = Number(e.intensity ?? e.objectiveIntensity ?? 0);
            return e.type === 'recovery' ? acc + val : acc - val;
          }, 0) || 0;

          const hasStreakInstance = calendarMode === 'streaks' && dayData?.events.some(e => e.streakCategory === activeStreak);

          let bgColor = undefined;
          let textColor = "text-gray-900";
          let style: React.CSSProperties = {};
          
          if (isTodayDay) {
            bgColor = "bg-purple-600 shadow-lg shadow-purple-200";
            textColor = "text-white";
          } else if (calendarMode === 'streaks') {
            if (hasStreakInstance) {
              bgColor = "bg-purple-100";
              textColor = "text-purple-900";
            } else {
              bgColor = "bg-gray-50";
            }
          } else if (score !== 0) {
            const alpha = Math.min(Math.abs(score) / 15, 0.35); // Max 35% opacity at score of 15
            const color = score > 0 ? '34, 197, 94' : '239, 68, 68'; // green-500 or red-500
            style = { backgroundColor: `rgba(${color}, ${alpha})` };
          } else {
            bgColor = "bg-gray-50";
          }

          return (
            <button
              key={day.toISOString()}
              onClick={() => onSelectDate(day)}
              className={cn(
                "aspect-square rounded-2xl flex flex-col items-center justify-center relative transition-all active:scale-90",
                !isCurrentMonth && "opacity-20",
                bgColor,
                textColor
              )}
              style={style}
            >
              {hasExpected && (
                <div className="absolute top-1.5 right-1.5 w-1 h-1 bg-purple-400 rounded-full animate-pulse" />
              )}
              {dailyDelta !== 0 && calendarMode === 'readiness' && (
                <div className={cn(
                  "absolute bottom-1 right-2 text-[7px] font-black",
                  dailyDelta > 0 ? "text-green-600" : "text-red-600",
                  isTodayDay && "text-white opacity-80"
                )}>
                  {dailyDelta > 0 ? `+${dailyDelta}` : dailyDelta}
                </div>
              )}
              {hasStreakInstance && (
                <div className="absolute bottom-1.5 w-1 h-1 bg-purple-600 rounded-full" />
              )}
              <span className={cn("text-sm font-bold")}>
                {format(day, 'd')}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-12 space-y-6">
        <div className="p-6 rounded-3xl bg-gray-50 border border-gray-100">
          <div className="mb-6 flex justify-between items-end">
            <div>
              <div className="text-2xl font-black text-gray-900">{getBanisterScore(new Date())}</div>
              <div className="text-[8px] font-black uppercase tracking-widest text-gray-400">Mental Bank Readiness</div>
            </div>
            <div className="text-[8px] font-black text-purple-600 uppercase tracking-widest pb-1">±14 Day Projection</div>
          </div>
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={readinessTimeline}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 7, fontWeight: 900, fill: '#cbd5e1' }}
                  interval={2}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 7, fontWeight: 900, fill: '#cbd5e1' }}
                  width={20}
                  domain={['dataMin - 1', 'dataMax + 1']} 
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontWeight: 900 }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-white p-3 rounded-2xl shadow-xl border border-gray-50">
                          <div className="text-[8px] font-black uppercase text-gray-400 mb-0.5">
                            {data.date} {data.isFuture ? '(Projected)' : data.isToday ? '(Today)' : ''}
                          </div>
                          <div className={cn("text-sm font-black", data.value >= 0 ? "text-green-600" : "text-red-600")}>
                            {data.value > 0 ? '+' : ''}{data.value}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Line 
                  type="monotone" 
                  data={readinessTimeline.map(d => ({ ...d, zero: 0 }))} 
                  dataKey="zero" 
                  stroke="#e2e8f0" 
                  strokeDasharray="5 5" 
                  dot={false} 
                  activeDot={false}
                />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#9333ea" 
                  strokeWidth={3} 
                  dot={(props: any) => {
                    const { cx, cy, payload } = props;
                    if (payload.isToday) return <circle cx={cx} cy={cy} r={5} fill="#9333ea" stroke="white" strokeWidth={2} />;
                    if (payload.hasExpected) return (
                      <g key={payload.date}>
                        <circle cx={cx} cy={cy} r={4} fill={payload.isFuture ? "#e9d5ff" : "#9333ea"} />
                        <circle cx={cx} cy={cy} r={6} fill="none" stroke="#a855f7" strokeWidth={1} className="animate-pulse" />
                      </g>
                    );
                    return <circle cx={cx} cy={cy} r={2} fill={payload.isFuture ? "#e9d5ff" : "#9333ea"} />;
                  }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-gray-50 border border-gray-100">
          <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Readiness Insights</h3>
          {(() => {
            const details = getBanisterDetails(new Date());
            return (
              <div className="space-y-4">
                {details.topContributors.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Top Impact</h4>
                    <div className="grid gap-2">
                      {details.topContributors.map((c, i) => (
                        <button 
                          key={i} 
                          onClick={() => setInspectedEvent({ event: c.event, dateStr: c.event.date })}
                          className="flex justify-between items-center bg-white p-3 rounded-xl border border-gray-100 hover:border-purple-200 hover:shadow-sm active:scale-[0.98] transition-all text-left group"
                        >
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-gray-700 group-hover:text-purple-600 transition-colors">{c.category}</span>
                            <span className="text-[7px] font-black text-gray-300 uppercase tracking-wider">{format(parseISO(c.event.date), 'MMM d')}</span>
                          </div>
                          <span className={cn("text-[10px] font-black", c.type === 'recovery' ? "text-green-600" : "text-red-600")}>
                            {c.type === 'recovery' ? '+' : '-'}{c.impact}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                
                {details.upcomingCliffs.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Upcoming Cliffs (Expiring)</h4>
                    <div className="grid gap-2">
                      {details.upcomingCliffs.map((c, i) => (
                        <button 
                          key={i} 
                          onClick={() => setInspectedEvent({ event: c.event, dateStr: c.event.date })}
                          className="flex justify-between items-center bg-gray-100/50 p-3 rounded-xl border border-dashed border-gray-200 hover:border-purple-200 active:scale-[0.98] transition-all text-left group"
                        >
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-gray-500 group-hover:text-purple-600 transition-colors">{c.category}</span>
                            <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter">Expires in {c.daysRemaining}d</span>
                          </div>
                          <span className="text-[10px] font-black text-gray-400 opacity-50">
                            {c.type === 'recovery' ? '+' : '-'}{c.impact}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        <div className="p-6 rounded-3xl bg-gray-50 border border-gray-100">
          <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Wins & Gratitude</h3>
          <div className="h-24 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={winData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 6, fontWeight: 900, fill: '#cbd5e1' }}
                  interval="preserveStartEnd"
                />
                <YAxis hide />
                <Tooltip 
                  cursor={{ fill: 'rgba(147, 51, 234, 0.05)' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontSize: '10px', fontWeight: 900 }}
                />
                <Bar dataKey="wins" fill="#9333ea" radius={[4, 4, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {allStreakStats.length > 0 && (
          <section className="space-y-4">
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest px-1">Streak Summaries</h3>
            <div className="grid gap-3">
              {allStreakStats.map(s => (
                <div key={s.category} className="p-6 rounded-3xl bg-gray-900 text-white shadow-xl space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                  <div>
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-1">{s.category} Streak</h3>
                    <div className="flex justify-between items-end">
                      <div className="text-4xl font-black">{s.current} <span className="text-xs opacity-60 uppercase">Days</span></div>
                      <div className="text-right">
                        <div className="text-[10px] font-black uppercase tracking-widest opacity-60">Status</div>
                        <div className="text-sm font-black text-purple-400">{s.resilient ? 'Unstoppable' : 'Recovering'}</div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                    <div className="space-y-1">
                      <div className="text-[8px] font-black uppercase tracking-widest opacity-60">30D Completion</div>
                      <div className="text-lg font-black text-purple-400">{s.completion30d}%</div>
                    </div>
                    <div className="space-y-1 text-right">
                      <div className="text-[8px] font-black uppercase tracking-widest opacity-60">Bounce Back</div>
                      <div className="text-lg font-black text-purple-400">{s.resilient ? 'Solid' : 'Low'}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {inspectedEvent && (
        <AddEventModal 
          dateStr={inspectedEvent.dateStr}
          existingEvent={inspectedEvent.event}
          onClose={() => setInspectedEvent(null)}
          onSubmit={(ev, newDate) => {
            if (inspectedEvent.dateStr !== newDate) {
              moveEvent(inspectedEvent.dateStr, newDate, { ...ev, id: inspectedEvent.event.id } as Event);
            } else {
              updateEvent(inspectedEvent.dateStr, { ...ev, id: inspectedEvent.event.id } as Event);
            }
            setInspectedEvent(null);
          }}
          onDelete={(id) => {
            if (confirm('Delete this instance?')) {
              deleteEvent(inspectedEvent.dateStr, id);
              setInspectedEvent(null);
            }
          }}
        />
      )}
    </div>
  );
};

const DailyLedger = ({ date, onSelectDate }: { date: Date, onSelectDate: (d: Date) => void }) => {
  const { state, updateAnswers, addEvent, updateEvent, deleteEvent, updateDayNote, updateDayMotto, addMotto, getBanisterScore, moveEvent } = useApp();
  const dateStr = format(date, 'yyyy-MM-dd');
  const dayData = state.days[dateStr] || { events: [], answers: {}, note: '', motto: '' };
  const score = getBanisterScore(date);
  const [modalMode, setModalMode] = useState<{ open: boolean, event?: Event }>({ open: false });
  const [isMottoLibraryOpen, setIsMottoLibraryOpen] = useState(false);
  
  const [isPulseCollapsed, setIsPulseCollapsed] = useState(() => {
    return localStorage.getItem('pulse_collapsed') === 'true';
  });
  const [isNoteCollapsed, setIsNoteCollapsed] = useState(() => {
    return localStorage.getItem('note_collapsed') === 'true';
  });

  const togglePulse = () => {
    const newState = !isPulseCollapsed;
    setIsPulseCollapsed(newState);
    localStorage.setItem('pulse_collapsed', String(newState));
  };

  const toggleNote = () => {
    const newState = !isNoteCollapsed;
    setIsNoteCollapsed(newState);
    localStorage.setItem('note_collapsed', String(newState));
  };

  const isLateNight = isToday(date) && new Date().getHours() < 6;

  return (
    <div className="flex flex-col h-full bg-white min-h-screen">
      {isLateNight && (
        <div className="bg-amber-50 px-6 py-3 border-b border-amber-100 flex items-center justify-between animate-in slide-in-from-top duration-300">
          <p className="text-[10px] font-bold text-amber-700">
            🌙 Past midnight. Logging for yesterday?
          </p>
          <button 
            onClick={() => onSelectDate(subDays(date, 1))}
            className="text-[10px] font-black uppercase tracking-widest text-amber-900 bg-amber-200/50 px-2 py-1 rounded-md active:scale-95 transition-all"
          >
            Switch to {format(subDays(date, 1), 'MMM d')}
          </button>
        </div>
      )}
      <header className="px-6 pt-12 pb-4 flex justify-between items-start bg-white">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">{format(date, 'MMM d')}</h1>
          <p className="text-gray-500 font-bold">{format(date, 'EEEE')}</p>
        </div>
        <div className={cn(
          "text-4xl font-black rounded-3xl p-4 min-w-[80px] text-center",
          score > 0 ? "text-green-600 bg-green-50" : score < 0 ? "text-red-600 bg-red-50" : "text-gray-300 bg-gray-50"
        )}>
          {score > 0 ? `+${score}` : score}
        </div>
      </header>

      <main className="flex-1 px-6 space-y-6 pb-32">
        {/* Daily Motto */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Daily Motto</h2>
            <button 
              onClick={() => setIsMottoLibraryOpen(true)}
              className="text-[10px] font-black uppercase tracking-widest text-purple-600 flex items-center gap-1 bg-purple-50 px-2 py-1 rounded-md active:scale-95 transition-all"
            >
              <Library size={10}/>
              Library
            </button>
          </div>
          <div className="space-y-3">
            <textarea
              value={dayData.motto || ''}
              onChange={(e) => updateDayMotto(dateStr, e.target.value)}
              onBlur={() => {
                if (dayData.motto) addMotto(dayData.motto);
              }}
              placeholder="Focus of the day..."
              className="w-full p-5 rounded-3xl bg-gray-50 border-none focus:ring-2 focus:ring-purple-600 font-black text-sm transition-all h-24 resize-none"
            />
          </div>
        </section>

        {/* Pulse Metrics */}
        <section className="space-y-3">
          <button 
            onClick={togglePulse}
            className="flex justify-between items-center w-full group"
          >
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Daily Pulse</h2>
            <span className="text-[10px] font-black text-purple-600 uppercase tracking-widest">{isPulseCollapsed ? 'Expand +' : 'Collapse -'}</span>
          </button>
          
          {!isPulseCollapsed && (
            <div className="space-y-3 animate-in fade-in duration-300">
              {state.config.daily_questions.map(q => {
                const currentValue = dayData.answers[q.id] || 0;
                return (
                  <div key={q.id} className="bg-gray-50 p-4 rounded-3xl border border-gray-100 space-y-3">
                    <h3 className="text-[9px] font-black uppercase tracking-widest text-gray-400">{q.prompt}</h3>
                    <div className="grid grid-cols-4 gap-1.5">
                      {q.options.map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => updateAnswers(dateStr, { [q.id]: currentValue === opt.value ? 0 : opt.value })}
                          className={cn(
                            "flex flex-col items-center p-2 rounded-xl border-2 transition-all",
                            currentValue === opt.value ? "bg-purple-600 border-purple-600 text-white shadow-md" : "bg-white border-transparent text-gray-400"
                          )}
                        >
                          <span className="text-sm font-black">{opt.value}</span>
                          <span className="text-[7px] font-black uppercase tracking-tighter mt-0.5">{opt.label}</span>
                        </button>
                      ))}
                    </div>
                    {currentValue > 0 && q.options.find(o => o.value === currentValue)?.description && (
                      <div className="bg-purple-100/50 p-3 rounded-2xl animate-in fade-in slide-in-from-top-1 duration-300">
                        <p className="text-[9px] font-bold text-purple-700 leading-relaxed">
                          {q.options.find(o => o.value === currentValue)?.description}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Daily Note */}
        <section className="space-y-3">
          <button 
            onClick={toggleNote}
            className="flex justify-between items-center w-full group"
          >
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Daily Note</h2>
            <span className="text-[10px] font-black text-purple-600 uppercase tracking-widest">{isNoteCollapsed ? 'Expand +' : 'Collapse -'}</span>
          </button>
          
          {!isNoteCollapsed && (
            <textarea
              value={dayData.note || ''}
              onChange={(e) => updateDayNote(dateStr, e.target.value)}
              placeholder="CNS state context..."
              className="w-full p-5 rounded-3xl bg-gray-50 border-none focus:ring-2 focus:ring-purple-600 font-bold h-24 resize-none text-sm animate-in fade-in duration-300"
            />
          )}
        </section>

        {/* Instances */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Instances</h2>
            <button 
              onClick={() => setModalMode({ open: true })}
              className="w-8 h-8 bg-gray-900 text-white rounded-xl flex items-center justify-center active:scale-90 transition-all"
            >
              <Plus size={18} strokeWidth={3} />
            </button>
          </div>
          <div className="grid gap-3">
            {dayData.events.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-300">No data logged</p>
              </div>
            ) : (
              dayData.events.map(event => {
                const Icon = getIcon(event.category);
                const isWin = event.type === 'win';
                return (
                  <button
                    key={event.id}
                    onClick={() => setModalMode({ open: true, event })}
                    className={cn(
                      "w-full group p-4 rounded-2xl bg-white border border-gray-100 shadow-sm active:scale-[0.98] transition-all text-left space-y-2 relative overflow-hidden",
                      isWin && "bg-purple-50/30 border-purple-100 shadow-purple-50"
                    )}
                  >
                    {event.isExpected && (
                      <div className="absolute top-0 right-0 bg-purple-100 text-purple-600 text-[7px] font-black px-2 py-0.5 rounded-bl-lg tracking-widest uppercase">
                        Planned
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center",
                          isWin ? "bg-purple-50 text-purple-600" : (event.type === 'recovery' ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600")
                        )}>
                          <Icon size={20} strokeWidth={3} />
                        </div>
                        <div>
                          <div className="text-xs font-black text-gray-900">{event.category}</div>
                          <div className="text-[9px] font-black uppercase tracking-widest text-gray-400">
                            {isWin ? event.duration : `${event.duration} • obj ${event.objectiveIntensity} • sub ${event.intensity}`}
                          </div>
                        </div>
                      </div>
                      {!isWin && (
                        <div className={cn(
                          "text-lg font-black",
                          event.type === 'recovery' ? "text-green-600" : "text-red-600"
                        )}>
                          {event.type === 'recovery' ? `+${event.intensity}` : `-${event.intensity}`}
                        </div>
                      )}
                    </div>
                    {event.notes && (
                      <div className="pl-13">
                        <p className="text-[10px] text-gray-500 font-medium line-clamp-2 italic">"{event.notes}"</p>
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </section>
      </main>

      {/* Floating Bottom Navigator */}
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 flex items-center gap-6 z-20 w-full max-w-xs justify-center">
        <button 
          onClick={() => onSelectDate(subDays(date, 1))}
          className="w-12 h-12 bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-gray-100 flex items-center justify-center text-gray-400 active:scale-90 active:text-purple-600 transition-all"
        >
          <ChevronLeft size={24} strokeWidth={3} />
        </button>
        
        <button
          onClick={() => setModalMode({ open: true })}
          className="w-16 h-16 bg-gray-900 text-white rounded-3xl shadow-2xl flex items-center justify-center active:scale-90 transition-all group"
        >
          <Plus size={32} strokeWidth={3} className="group-hover:rotate-90 transition-transform duration-300" />
        </button>

        <button 
          onClick={() => onSelectDate(addDays(date, 1))}
          className="w-12 h-12 bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-gray-100 flex items-center justify-center text-gray-400 active:scale-90 active:text-purple-600 transition-all"
        >
          <ChevronRight size={24} strokeWidth={3} />
        </button>
      </div>

      {modalMode.open && (
        <AddEventModal 
          dateStr={dateStr} 
          existingEvent={modalMode.event}
          onClose={() => setModalMode({ open: false })} 
          onDelete={(id) => {
            if (confirm('Delete this instance?')) {
              deleteEvent(dateStr, id); 
              setModalMode({ open: false });
            }
          }}
          onSubmit={(ev, newDate) => {
            if (modalMode.event) {
              if (dateStr !== newDate) {
                moveEvent(dateStr, newDate, { ...ev, id: modalMode.event.id } as Event);
              } else {
                updateEvent(dateStr, { ...ev, id: modalMode.event.id } as Event);
              }
            } else {
              addEvent(newDate, ev as Omit<Event, 'id'>);
            }
            setModalMode({ open: false });
          }}
        />
      )}

      {isMottoLibraryOpen && (
        <MottoLibraryModal 
          onClose={() => setIsMottoLibraryOpen(false)}
          onSelect={(m) => {
            updateDayMotto(dateStr, m);
            setIsMottoLibraryOpen(false);
          }}
        />
      )}
    </div>
  );
};

const MottoLibraryModal = ({ onClose, onSelect }: { onClose: () => void, onSelect: (m: string) => void }) => {
  const { state, deleteMotto, updateMotto } = useApp();
  
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'unset'; };
  }, []);

  const [editingMotto, setEditingMotto] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const startEdit = (m: string) => {
    setEditingMotto(m);
    setEditValue(m);
  };

  const saveEdit = () => {
    if (editingMotto && editValue) {
      updateMotto(editingMotto, editValue);
      setEditingMotto(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900/60 flex items-end sm:items-center justify-center z-50 p-4 backdrop-blur-md text-gray-900">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] flex flex-col max-h-[80vh] overflow-hidden animate-in slide-in-from-bottom duration-500 relative text-left">
        <div className="flex justify-between items-center p-7 pb-4 bg-white z-10 border-b border-gray-50">
          <h2 className="text-xl font-black tracking-tight text-gray-900">Motto Library</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center bg-gray-100 rounded-full text-gray-400 active:scale-90 transition-transform">
            <X size={16} strokeWidth={3}/>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-7 pt-4 space-y-4">
          {state.mottos.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-[2rem] border border-dashed border-gray-200">
              <p className="text-xs font-bold text-gray-400">Library is empty.</p>
              <p className="text-[10px] text-gray-300 mt-1">Mottos save automatically when typed in daily view.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {state.mottos.map(m => (
                <div key={m} className="group flex items-center justify-between p-4 rounded-2xl bg-gray-50 border border-transparent hover:border-purple-200 transition-all">
                  {editingMotto === m ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input 
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={saveEdit}
                        onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                        className="flex-1 bg-white px-3 py-1.5 rounded-lg border-2 border-purple-200 font-bold text-sm focus:outline-none"
                      />
                      <button onClick={saveEdit} className="text-green-600"><Check size={20}/></button>
                    </div>
                  ) : (
                    <>
                      <button 
                        onClick={() => onSelect(m)}
                        className="flex-1 text-sm font-black text-gray-900 text-left pr-4"
                      >
                        {m}
                      </button>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => startEdit(m)} className="p-2 text-gray-400 hover:text-purple-600"><Edit2 size={16}/></button>
                        <button 
                          onClick={() => {
                            if (confirm('Delete this motto from library?')) {
                              deleteMotto(m);
                            }
                          }} 
                          className="p-2 text-gray-400 hover:text-red-500"
                        >
                          <X size={16}/>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const SettingsView = () => {
  const { state, updateAnthropicKey, updateSystemPrompt, addStreakCategory, deleteStreakCategory, importState, cloud } = useApp();
  const [key, setKey] = useState(state.anthropicKey || '');
  const [showKey, setShowKey] = useState(false);
  const [keyCopied, setKeyCopied] = useState(false);
  const [prompt, setPrompt] = useState(state.systemPrompt || '');
  const [newStreakCat, setNewStreakCategory] = useState('');

  const save = () => {
    updateAnthropicKey(key);
    updateSystemPrompt(prompt);
    alert(cloud.enabled ? 'Settings saved. Your Anthropic key stays on this device only.' : 'Settings saved locally.');
  };

  const [backup, setBackup] = useState<(BuiltBackup & { message: string }) | null>(null);

  const deliver = async (b: BuiltBackup) => {
    const result = await shareOrDownloadBackup(b.json, b.filename);
    const message =
      result === 'shared' ? 'Sent to the share sheet. Pick "Save to Files" to keep it.' :
      result === 'downloaded' ? 'Download started. Check your Downloads / Files app.' :
      result === 'cancelled' ? 'Share cancelled. Tap Save file again, or use Copy.' :
      'Could not save a file here. Use Copy below.';
    setBackup(prev => (prev ? { ...prev, message } : prev));
  };

  const exportData = () => {
    const built = buildBackup(state);
    setBackup({ ...built, message: 'Preparing…' });
    void deliver(built); // called synchronously from the tap so mobile browsers allow the share sheet
  };

  const copyBackup = async () => {
    if (!backup) return;
    const ok = await copyText(backup.json);
    setBackup({ ...backup, message: ok ? 'Copied to clipboard. Paste it somewhere safe.' : 'Copy was blocked. Open "Show raw text" and copy it by hand.' });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const json = event.target?.result as string;
      if (confirm('Importing will overwrite your current data. Continue?')) {
        const result = importState(json);
        alert(result.ok ? `Imported: ${describeCounts(result.counts)}` : `Import failed: ${result.error}`);
      }
    };
    reader.onerror = () => alert('Could not read that file.');
    reader.readAsText(file);
    input.value = '';
  };

  return (
    <div className="p-8 bg-white min-h-screen text-gray-900 pb-32">
      <header className="mb-12">
        <h1 className="text-3xl font-black tracking-tight mb-1">Settings</h1>
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400">Environment Control</p>
      </header>

      <div className="space-y-10 text-left">
        {cloud.enabled && (
          <div className="space-y-3 p-4 rounded-2xl bg-gray-50 border border-gray-100">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Account &amp; Sync</p>
            <p className="text-xs font-bold text-gray-900 break-words">{cloud.email ?? 'Signed in'}</p>
            <p className={cn(
              'text-[10px] font-black uppercase tracking-widest',
              cloud.status === 'synced' ? 'text-green-600' : cloud.status === 'error' ? 'text-red-500' : 'text-purple-600'
            )}>
              {cloud.status === 'synced' ? 'All changes saved to the cloud' :
               cloud.status === 'saving' || cloud.status === 'loading' ? 'Saving…' :
               cloud.status === 'offline' ? 'Offline - saved on this device, will sync when back online' :
               'Sync problem - changes are safe on this device'}
              {cloud.status === 'synced' && cloud.lastSyncedAt ? ` · ${format(new Date(cloud.lastSyncedAt), 'h:mm a')}` : ''}
            </p>
            {cloud.error && <p className="text-[10px] font-bold text-red-500 break-words">{cloud.error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={cloud.syncNow}
                className="py-3 px-4 bg-white text-gray-900 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-gray-200 active:scale-95 transition-all"
              >
                Sync now
              </button>
              <button
                onClick={() => {
                  const unsynced = cloud.status !== 'synced';
                  const msg = unsynced
                    ? 'Some changes have not reached the cloud yet. They stay on this device until you sign back in. Sign out anyway?'
                    : 'Sign out of Omokage on this device?';
                  if (confirm(msg)) void cloud.signOut();
                }}
                className="py-3 px-4 bg-white text-gray-900 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-gray-200 active:scale-95 transition-all"
              >
                Sign out
              </button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Anthropic API Key</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={showKey ? key : key ? '•'.repeat(Math.min(key.length, 32)) : ''}
              readOnly={!showKey && !!key}
              onChange={(e) => setKey(e.target.value)}
              onFocus={() => setShowKey(true)}
              placeholder="paste key here..."
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              className="flex-1 min-w-0 p-5 rounded-3xl bg-gray-50 border-none focus:ring-2 focus:ring-purple-600 font-black text-sm select-text"
            />
            <button
              type="button"
              disabled={!key}
              onClick={async () => {
                if (await copyText(key)) { setKeyCopied(true); setTimeout(() => setKeyCopied(false), 1500); }
              }}
              className="px-4 bg-gray-900 text-white rounded-3xl font-black text-[10px] uppercase tracking-widest active:scale-95 disabled:opacity-30"
            >
              {keyCopied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Personal System Prompt</label>
          <textarea 
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Who are you? Personalizes insights."
            className="w-full p-5 rounded-3xl bg-gray-50 border-none focus:ring-2 focus:ring-purple-600 font-bold text-xs h-32 resize-none"
          />
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-purple-400">Streak Categories</label>
          <div className="flex gap-2">
            <input 
              value={newStreakCat}
              onChange={(e) => setNewStreakCategory(e.target.value)}
              placeholder="New streak (e.g. 'No Sugar')"
              className="flex-1 p-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-purple-600 font-bold text-xs"
            />
            <button 
              onClick={() => { if (newStreakCat) { addStreakCategory(newStreakCat); setNewStreakCategory(''); } }}
              className="px-4 bg-gray-900 text-white rounded-xl font-black text-[10px] uppercase active:scale-95"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {state.streakCategories.map(sc => (
              <div key={sc} className="flex items-center gap-2 px-3 py-1.5 bg-purple-50 text-purple-600 rounded-lg border border-purple-100">
                <span className="text-[10px] font-black uppercase tracking-wider">{sc}</span>
                <button 
                  onClick={() => { if (confirm(`Delete streak category "${sc}"?`)) deleteStreakCategory(sc); }} 
                  className="text-purple-300 hover:text-red-500"
                >
                  <X size={12} strokeWidth={3} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 pt-6 border-t border-gray-100">
          <button
            onClick={save}
            className="w-full py-4 bg-gray-900 text-white rounded-2xl font-black text-base active:scale-95 transition-all shadow-lg"
          >
            Save All Settings
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={exportData}
              className="flex items-center justify-center gap-2 py-3 px-4 bg-gray-50 text-gray-900 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-gray-100 active:scale-95 transition-all"
            >
              <Download size={14} />
              Export
            </button>
            <label className="flex items-center justify-center gap-2 py-3 px-4 bg-gray-50 text-gray-900 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-gray-100 active:scale-95 transition-all cursor-pointer">
              <Upload size={14} />
              Import
              <input type="file" accept=".json,application/json" onChange={handleImport} className="hidden" />
            </label>
          </div>

          {backup && (
            <div className="space-y-3 p-4 rounded-2xl bg-gray-50 border border-gray-100 text-left">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Backup ready</p>
              <p className="text-xs font-bold text-gray-900 break-words">{describeCounts(backup.counts)}</p>
              <p className="text-[10px] font-bold text-gray-400">
                {backup.filename} · {(backup.bytes / 1024).toFixed(1)} KB · {backup.verified ? 'check passed ✓' : 'CHECK FAILED - do not rely on this file'}
              </p>
              <p className="text-[10px] font-bold text-purple-600">{backup.message}</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => { void deliver(backup); }}
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-gray-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all"
                >
                  <Download size={14} />
                  Save file
                </button>
                <button
                  onClick={() => { void copyBackup(); }}
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-white text-gray-900 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-gray-200 active:scale-95 transition-all"
                >
                  <Copy size={14} />
                  Copy
                </button>
              </div>
              <details>
                <summary className="text-[10px] font-black uppercase tracking-widest text-gray-400 cursor-pointer">Show raw text</summary>
                <textarea
                  readOnly
                  value={backup.json}
                  onFocus={(e) => e.currentTarget.select()}
                  className="mt-2 w-full h-40 p-3 rounded-xl bg-white border border-gray-200 font-mono text-[10px]"
                />
              </details>
              <p className="text-[10px] font-bold text-gray-400">Your Anthropic API key is never included in backups.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AddEventModal = ({ dateStr, existingEvent, onClose, onSubmit, onDelete }: { 
  dateStr: string, 
  existingEvent?: Event, 
  onClose: () => void, 
  onSubmit: (ev: any, newDate: string) => void,
  onDelete: (id: string) => void
}) => {
  const { state } = useApp();
  const [targetDate, setTargetDate] = useState(dateStr);
  
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'unset'; };
  }, []);

  const [type, setType] = useState<EventType>(existingEvent?.type || 'training');
  const [category, setCategory] = useState(existingEvent?.category || (type === 'training' ? state.config.categories.training[0] : type === 'recovery' ? state.config.categories.recovery[0] : state.config.categories.training[0]));
  const [intensity, setIntensity] = useState(existingEvent?.intensity ?? 2); // Subjective (1-4)
  const [objIntensity, setObjIntensity] = useState(existingEvent?.objectiveIntensity ?? 4); // Objective (1-10, log-like scale v2)
  const [duration, setDuration] = useState<Duration>(existingEvent?.duration || '<1h');
  const [notes, setNotes] = useState(existingEvent?.notes || '');
  const [streakCategory, setStreakCategory] = useState(existingEvent?.streakCategory || '');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const categories = type === 'win' 
    ? [...state.config.categories.training, ...state.config.categories.recovery] 
    : (type === 'training' ? state.config.categories.training : state.config.categories.recovery);
  const scales = type === 'training' ? state.config.scales.training : state.config.scales.recovery;

  const DURATION_OPTS: { val: Duration, label: string }[] = [
    { val: '<1h', label: '< 1h' },
    { val: 'couple hours', label: '1-3h' },
    { val: 'half day', label: '4-6h' },
    { val: 'whole day', label: 'Day' }
  ];

  const selectedObjective = type !== 'win' ? scales.objective.find(o => o.value === objIntensity) : null;

  return (
    <div className="fixed inset-0 bg-gray-900/60 flex items-end sm:items-center justify-center z-50 p-4 backdrop-blur-md text-gray-900">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] flex flex-col max-h-[90vh] overflow-hidden animate-in slide-in-from-bottom duration-500 relative text-left">
        {/* Fixed Header */}
        <div className="flex justify-between items-center p-7 pb-4 bg-white z-10 border-b border-gray-50">
          <h2 className="text-xl font-black tracking-tight">{existingEvent ? 'Edit Instance' : 'Log Instance'}</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center bg-gray-100 rounded-full text-gray-400 active:scale-90 transition-transform">
            <X size={16} strokeWidth={3}/>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-7 pt-4 space-y-6">
          <div className="flex p-1 bg-gray-100 rounded-2xl">
            <button
              onClick={() => { setType('training'); setCategory(state.config.categories.training[0]); }}
              className={cn("flex-1 py-2.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all", type === 'training' ? "bg-white text-red-600 shadow-sm" : "text-gray-400")}
            >
              Training
            </button>
            <button
              onClick={() => { setType('recovery'); setCategory(state.config.categories.recovery[0]); }}
              className={cn("flex-1 py-2.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all", type === 'recovery' ? "bg-white text-green-600 shadow-sm" : "text-gray-400")}
            >
              Recovery
            </button>
            <button
              onClick={() => { setType('win'); setCategory('Win'); }}
              className={cn("flex-1 py-2.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all", type === 'win' ? "bg-white text-purple-600 shadow-sm" : "text-gray-400")}
            >
              Win
            </button>
          </div>

          <div className="space-y-5">
            <div className="flex flex-col space-y-2">
              <label className="text-[9px] font-black uppercase tracking-[0.2em] text-purple-400">Target Date</label>
              <div className="relative group">
                <input 
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer z-10 w-full h-full"
                />
                <div className="w-full p-4 rounded-2xl bg-gray-50 border-none group-hover:bg-gray-100 transition-colors flex items-center justify-between">
                  <span className="text-xs font-black text-gray-900">{format(parseISO(targetDate), 'EEEE, MMM d, yyyy')}</span>
                  <Calendar size={14} className="text-purple-600" />
                </div>
              </div>
            </div>

            {type !== 'win' && (
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-400">Category</label>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map(c => {
                    const Icon = getIcon(c);
                    return (
                      <button
                        key={c}
                        onClick={() => setCategory(c)}
                        className={cn(
                          "flex items-center gap-2 px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border-2 transition-all",
                          category === c ? "bg-gray-900 text-white border-gray-900 shadow-md" : "bg-white text-gray-400 border-gray-50 hover:border-gray-200"
                        )}
                      >
                        <Icon size={12} strokeWidth={3} />
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {state.streakCategories.length > 0 && (
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-[0.2em] text-purple-400">Assign to Streak</label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setStreakCategory('')}
                    className={cn(
                      "px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border-2 transition-all",
                      streakCategory === '' ? "bg-purple-600 text-white border-purple-600 shadow-md" : "bg-white text-gray-400 border-gray-50"
                    )}
                  >
                    None
                  </button>
                  {state.streakCategories.map(sc => (
                    <button
                      key={sc}
                      onClick={() => setStreakCategory(sc)}
                      className={cn(
                        "px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border-2 transition-all",
                        streakCategory === sc ? "bg-purple-600 text-white border-purple-600 shadow-md" : "bg-white text-gray-400 border-gray-50"
                      )}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-400">Duration</label>
              <div className="grid grid-cols-4 gap-1.5">
                {DURATION_OPTS.map(d => (
                  <button
                    key={d.val}
                    onClick={() => setDuration(d.val)}
                    className={cn(
                      "py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest border-2 transition-all",
                      duration === d.val ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-400 border-gray-50"
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {type !== 'win' && (
              <div className="space-y-4 bg-gray-50 p-4 rounded-3xl border border-gray-100">
                <div className="space-y-3">
                  <div className="flex justify-between items-end">
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-400 italic">Objective Complexity</label>
                      <div className="text-sm font-black text-gray-900 mt-1">{selectedObjective?.label}</div>
                    </div>
                    <span className="text-lg font-black text-gray-900">{objIntensity}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {scales.objective.map(o => (
                      <button
                        key={o.value}
                        onClick={() => setObjIntensity(o.value)}
                        className={cn(
                          "w-8 h-8 rounded-lg font-black text-xs border-2 transition-all",
                          objIntensity === o.value ? "bg-gray-900 border-gray-900 text-white" : "bg-white border-transparent text-gray-300"
                        )}
                      >
                        {o.value}
                      </button>
                    ))}
                  </div>
                  <p className="text-[8px] font-bold text-gray-400 leading-tight italic min-h-[2em]">
                    {selectedObjective?.description}
                  </p>
                </div>

                <div className="space-y-3 border-t border-gray-200 pt-4">
                  <div className="flex justify-between items-end">
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-[0.2em] text-purple-400 italic">
                        {type === 'training' ? 'Subjective RPE' : 'Subjective Yield'}
                      </label>
                      <div className={cn("text-sm font-black mt-1", type === 'training' ? "text-red-600" : "text-green-600")}>
                        {scales.subjective.find(s => s.value === Math.round(intensity))?.label}
                      </div>
                    </div>
                    <span className={cn("text-lg font-black", type === 'training' ? "text-red-600" : "text-green-600")}>{intensity}</span>
                  </div>
                  <div className="px-2 py-4">
                    <input 
                      type="range"
                      min={scales.subjective[0].value}
                      max={scales.subjective[scales.subjective.length - 1].value}
                      step="0.5"
                      value={intensity}
                      onChange={(e) => setIntensity(parseFloat(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                    />
                    <div className="flex justify-between mt-2 px-1">
                      {scales.subjective.map(s => (
                        <span key={s.value} className="text-[8px] font-black text-gray-300 uppercase">{s.value}</span>
                      ))}
                    </div>
                  </div>
                  <p className="text-[8px] font-bold text-gray-400 leading-tight italic min-h-[2em]">
                    {scales.subjective.find(s => s.value === Math.round(intensity))?.description}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-400">{type === 'win' ? 'The Win / Gratitude' : 'Context Notes'}</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-4 rounded-2xl bg-gray-50 border-none focus:ring-2 focus:ring-gray-900 font-bold h-24 resize-none text-xs"
                placeholder={type === 'win' ? "What went well? What are you grateful for?" : "..."}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            {existingEvent && (
              <div className="relative flex flex-1">
                {showDeleteConfirm ? (
                  <div className="flex w-full gap-2 animate-in fade-in zoom-in duration-200">
                    <button onClick={() => onDelete(existingEvent.id)} className="flex-1 py-4 bg-red-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest">Confirm Delete</button>
                    <button onClick={() => setShowDeleteConfirm(false)} className="px-4 bg-gray-100 text-gray-400 rounded-2xl font-black text-xs uppercase">Cancel</button>
                  </div>
                ) : (
                  <button onClick={() => setShowDeleteConfirm(true)} className="w-16 h-full bg-red-50 text-red-600 rounded-2xl font-black flex items-center justify-center active:scale-95 transition-transform"><X/></button>
                )}
              </div>
            )}
            {!showDeleteConfirm && (
              <button
                onClick={() => {
                  const automatedIsExpected = parseISO(targetDate) > startOfDay(new Date());
                  onSubmit({ 
                    type, 
                    category, 
                    intensity: type === 'win' ? 0 : intensity, 
                    objectiveIntensity: type === 'win' ? 0 : objIntensity, 
                    duration, 
                    custom_data: existingEvent?.custom_data || {}, 
                    notes, 
                    isExpected: automatedIsExpected, 
                    date: targetDate,
                    streakCategory: streakCategory || undefined
                  }, targetDate);
                }}
                className="flex-1 py-4 bg-gray-900 text-white rounded-2xl font-black text-base active:scale-95 transition-all shadow-lg shadow-gray-200"
              >
                {existingEvent ? 'Update Instance' : 'Save Instance'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [view, setView] = useState<'home' | 'morning' | 'focus' | 'ledger' | 'insights' | 'settings'>('home');
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Handle scroll locking for modals (e.g. AddEventModal, though it's technically handled by 'fixed')
  // We'll manage it more explicitly if we have overflow issues.

  const navigateToLedger = (date: Date) => {
    setSelectedDate(date);
    setView('ledger');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col max-w-md mx-auto relative shadow-2xl overflow-hidden">
      <div className="flex-1 overflow-y-auto bg-white pb-20 no-scrollbar">
        {view === 'home' ? (
          <CalendarView onSelectDate={navigateToLedger} onOpenModule={(v) => setView(v)} />
        ) : view === 'morning' ? (
          <MorningView onBack={() => setView('home')} />
        ) : view === 'focus' ? (
          <FocusView onBack={() => setView('home')} />
        ) : view === 'ledger' ? (
          <DailyLedger date={selectedDate} onSelectDate={navigateToLedger} />
        ) : view === 'insights' ? (
          <InsightsView />
        ) : (
          <SettingsView />
        )}
      </div>

      <nav className="h-20 bg-white/80 backdrop-blur-md border-t border-gray-100 fixed bottom-0 w-full max-w-md flex items-center justify-around z-10 px-6">
        <button
          onClick={() => setView('home')}
          className={cn("flex flex-col items-center gap-1 transition-all", (view === 'home' || view === 'morning' || view === 'focus') ? "text-purple-600 scale-110" : "text-gray-300")}
        >
          <Home size={22} strokeWidth={3} />
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Pulse</span>
        </button>
        <button
          onClick={() => navigateToLedger(new Date())}
          className={cn("flex flex-col items-center gap-1 transition-all", view === 'ledger' ? "text-purple-600 scale-110" : "text-gray-300")}
        >
          <ClipboardList size={22} strokeWidth={3} />
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Daily</span>
        </button>
        <button
          onClick={() => setView('insights')}
          className={cn("flex flex-col items-center gap-1 transition-all", view === 'insights' ? "text-purple-600 scale-110" : "text-gray-300")}
        >
          <Activity size={22} strokeWidth={3} />
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Insights</span>
        </button>
        <button
          onClick={() => setView('settings')}
          className={cn("flex flex-col items-center gap-1 transition-all", view === 'settings' ? "text-purple-600 scale-110" : "text-gray-300")}
        >
          <SettingsIcon size={22} strokeWidth={3} />
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Settings</span>
        </button>
      </nav>
    </div>
  );
}
