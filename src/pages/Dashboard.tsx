import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, Clock, AlertCircle, PlayCircle, 
  ChevronLeft, ChevronRight, MoreHorizontal,
  Users, ChevronDown
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useUser } from '../context/UserContext';
import { EVENT_TYPES } from '../lib/constants';
import type { UserType } from '../lib/constants';

// --- Types ---
interface Task { id: string; due_date: string; status: string; priority?: string; }
interface CalendarEvent { 
  id: string; 
  date: string; 
  title: string; 
  type: string; 
  team_id?: string | null;
  assignee_id?: string;
  _animate?: boolean; 
}
interface Activity { 
  id: string; 
  user_id: string;
  user_name: string;
  user_initials: string;
  action: string; 
  target: string; 
  time: string; 
  bg: string; 
  team_id?: string;
  _animate?: boolean; 
}

const CURRENT_USER = {
  id: 'u1',
  name: 'Alex Morgan',
  initials: 'AM',
  avatarColor: 'bg-indigo-500'
};

const TEAM_MEMBERS: Record<string, { id: string; name: string; initials: string; color: string }> = {
  'u1': { id: 'u1', name: 'Alex Morgan', initials: 'AM', color: 'bg-indigo-500' },
  'u2': { id: 'u2', name: 'John Doe', initials: 'JD', color: 'bg-emerald-500' },
  'u3': { id: 'u3', name: 'Sarah Jones', initials: 'SJ', color: 'bg-amber-500' },
};

// --- Initial Dummy Data ---
const initialTasks = [
  { id: 't1', title: 'Design System Review', priority: 'critical', time: '10:00 AM' },
  { id: 't2', title: 'Client Presentation', priority: 'high', time: '11:30 AM' },
  { id: 't3', title: 'Update Dependencies', priority: 'medium', time: '02:00 PM' },
  { id: 't4', title: 'Team Sync', priority: 'low', time: '04:00 PM' },
];

const teams = [
  { id: 'tm1', name: 'Frontend Guild', members: ['JD', 'AS', 'MK', '+2'], color: 'bg-indigo-100 text-indigo-700' },
  { id: 'tm2', name: 'Product Core', members: ['RT', 'PL'], color: 'bg-teal-100 text-teal-700' },
];

const personalTimeline = [
  { id: 'tl1', time: '09:00', title: 'Review PRs', location: 'GitHub', color: 'bg-[#52C1A3]' },
  { id: 'tl2', time: '13:00', title: 'Lunch Break', location: 'Cafeteria', color: 'bg-stone-300' },
  { id: 'tl3', time: '15:00', title: 'Focus Work', location: 'Desk', color: 'bg-[#F19A5C]' },
];

const teamTimeline = [
  { id: 'ttl1', time: '09:00', title: 'Daily Standup', location: 'Meet Room A', color: 'bg-[#F19A5C]' },
  { id: 'ttl2', time: '10:30', title: 'Design Review', location: 'Zoom', color: 'bg-[#D66567]' },
  { id: 'ttl3', time: '14:00', title: 'Sprint Planning', location: 'Meet Room B', color: 'bg-[#52C1A3]' },
];

const initialActivity: Activity[] = [
  { id: 'a1', user_id: 'u2', user_name: 'John Doe', user_initials: 'JD', action: 'completed task', target: 'Update Navbar', time: '2h ago', bg: 'bg-emerald-500', team_id: 'tm1' },
  { id: 'a2', user_id: 'u3', user_name: 'Sarah Jones', user_initials: 'SJ', action: 'commented on', target: 'Auth Flow', time: '4h ago', bg: 'bg-amber-500', team_id: 'tm1' },
  { id: 'a3', user_id: 'u1', user_name: 'Alex Morgan', user_initials: 'AM', action: 'moved task', target: 'Footer Redesign', time: '1d ago', bg: 'bg-indigo-500', team_id: null as any },
];

const EVENT_COLORS: Record<string, string> = {};
[...EVENT_TYPES.student, ...EVENT_TYPES.professional].forEach(
  (t) => (EVENT_COLORS[t.label] = t.color)
);

// --- Components ---

function ProgressRing({ percentage }: { percentage: number }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  
  return (
    <div className="relative flex items-center justify-center">
      <svg className="transform -rotate-90 w-32 h-32">
        <circle cx="64" cy="64" r={radius} stroke="rgba(255,255,255,0.25)" strokeWidth="12" fill="transparent" />
        <circle 
          cx="64" cy="64" r={radius} 
          stroke="#C9D6A5" 
          strokeWidth="12" 
          fill="transparent" 
          strokeDasharray={circumference} 
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-white">
        <span className="text-2xl font-black leading-none">{percentage}%</span>
        <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Done</span>
      </div>
    </div>
  );
}

function CalendarCard({ events, onAddEvent, mode, userType }: { events: CalendarEvent[], onAddEvent: (e: CalendarEvent) => void, mode: 'personal'|'team', userType: UserType }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  
  const currentEventTypes = EVENT_TYPES[userType] || EVENT_TYPES.student;
  
  // Popover Form State
  const [formData, setFormData] = useState({ title: '', type: currentEventTypes[0].label, time: '', notes: '', assignee_id: '' });

  // Update default type when mode or userType changes
  useEffect(() => {
    setFormData(prev => ({ ...prev, type: currentEventTypes[0].label, assignee_id: '' }));
  }, [mode, userType, currentEventTypes]);

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
  
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDay === 0 ? 6 : firstDay - 1 }, (_, i) => i);
  
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelectedDate(null); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDate && formData.title) {
      onAddEvent({
        id: crypto.randomUUID(),
        date: selectedDate,
        title: formData.title,
        type: formData.type,
        assignee_id: mode === 'team' ? formData.assignee_id || undefined : undefined
      });
      setFormData({ title: '', type: currentEventTypes[0].label, time: '', notes: '', assignee_id: '' });
      setSelectedDate(null);
    }
  };

  const selectedDateEvents = events.filter(e => e.date === selectedDate);
  const formattedSelectedDate = selectedDate ? new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' }) : '';

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full border border-stone-200 relative">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-bold text-[#006D5B]">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h3>
        <div className="flex gap-1 text-[#006D5B]">
          <button onClick={prevMonth} className="p-1 rounded-lg hover:bg-[#006D5B]/10 transition-colors"><ChevronLeft size={16} /></button>
          <button onClick={nextMonth} className="p-1 rounded-lg hover:bg-[#006D5B]/10 transition-colors"><ChevronRight size={16} /></button>
        </div>
      </div>
      
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-stone-500 mb-2">
        <div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div><div>Su</div>
      </div>
      
      <div className="grid grid-cols-7 gap-1 text-center text-sm font-medium flex-1 content-start">
        {blanks.map(b => <div key={`blank-${b}`} className="p-1" />)}
        {days.map(d => {
          const formattedDate = `${currentDate.getFullYear()}-${String(currentDate.getMonth()+1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const isToday = d === new Date().getDate() && currentDate.getMonth() === new Date().getMonth() && currentDate.getFullYear() === new Date().getFullYear();
          const isSelected = formattedDate === selectedDate;
          const dayEvents = events.filter(e => e.date === formattedDate);
          
          // Deduplicate types for dots
          const uniqueTypes = Array.from(new Set(dayEvents.map(e => e.type)));
          const visibleDots = uniqueTypes.slice(0, 3);
          const hasMore = uniqueTypes.length > 3;

          return (
            <div key={d} className="p-1 relative">
              <div 
                onClick={() => setSelectedDate(formattedDate)}
                className={`w-7 h-7 mx-auto flex items-center justify-center rounded-full cursor-pointer transition-colors ${
                  isToday ? 'bg-[#006D5B] text-white font-bold shadow-sm' : 
                  isSelected ? 'bg-[#52C1A3]/20 text-[#006D5B]' :
                  'text-stone-800 hover:bg-[#006D5B]/5'
                } ${dayEvents.length > 0 && !isToday ? 'font-bold' : ''}`}
              >
                {d}
              </div>
              {visibleDots.length > 0 && (
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex items-center gap-0.5 mt-0.5">
                  {visibleDots.map((type, i) => (
                    <div key={i} className={`w-1.5 h-1.5 rounded-full ${EVENT_COLORS[type] || 'bg-stone-400'}`}></div>
                  ))}
                  {hasMore && <span className="text-[8px] font-bold text-stone-500">+{uniqueTypes.length - 3}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Date Popover Modal */}
      {selectedDate && (
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          <div className="absolute inset-0 bg-white/50 backdrop-blur-sm rounded-2xl" onClick={() => setSelectedDate(null)} />
          <div className="relative bg-white w-[95%] max-w-[300px] rounded-xl shadow-xl border border-stone-200 p-4 z-30">
            <h4 className="text-sm font-black text-[#006D5B] mb-3">{formattedSelectedDate}</h4>
            
            <div className="space-y-2 mb-4 max-h-[100px] overflow-y-auto custom-scrollbar">
              {selectedDateEvents.length > 0 ? (
                selectedDateEvents.map(e => (
                  <div key={e.id} className="flex items-center justify-between bg-white rounded p-2 border border-stone-200 hover:bg-[#006D5B]/5 transition-colors">
                    <div className="flex flex-col pr-2 min-w-0">
                      <span className="text-xs font-semibold text-stone-800 truncate">{e.title}</span>
                      {e.assignee_id && TEAM_MEMBERS[e.assignee_id] && (
                        <span className="text-[10px] text-stone-500 truncate">@{TEAM_MEMBERS[e.assignee_id].name}</span>
                      )}
                    </div>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full text-white font-bold whitespace-nowrap ${EVENT_COLORS[e.type] || 'bg-stone-500'}`}>{e.type}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs font-medium text-stone-500 italic">No events yet.</p>
              )}
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-3 border-t border-stone-200 pt-3">
              <h5 className="text-xs font-bold text-[#006D5B]">Add Event</h5>
              <div>
                <label className="block text-[10px] font-semibold text-stone-700 mb-0.5">Title</label>
                <input required type="text" placeholder="Title" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full text-xs px-2 py-1.5 rounded-xl bg-white border border-stone-300 text-stone-800 placeholder-stone-400 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30" />
              </div>
              
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-[10px] font-semibold text-stone-700 mb-0.5">Type</label>
                  <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className="w-full text-xs px-2 py-1.5 rounded-xl bg-white border border-stone-300 text-stone-800 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30">
                    {currentEventTypes.map(type => <option key={type.label} value={type.label}>{type.label}</option>)}
                  </select>
                </div>
                <div className="w-20">
                  <label className="block text-[10px] font-semibold text-stone-700 mb-0.5">Time</label>
                  <input type="text" placeholder="09:00" value={formData.time} onChange={e => setFormData({...formData, time: e.target.value})} className="w-full text-xs px-2 py-1.5 rounded-xl bg-white border border-stone-300 text-stone-800 placeholder-stone-400 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30" />
                </div>
              </div>

              {mode === 'team' && (
                <div>
                  <label className="block text-[10px] font-semibold text-stone-700 mb-0.5">Assignee</label>
                  <select value={formData.assignee_id} onChange={e => setFormData({...formData, assignee_id: e.target.value})} className="w-full text-xs px-2 py-1.5 rounded-xl bg-white border border-stone-300 text-stone-800 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30">
                    <option value="">Unassigned</option>
                    {Object.values(TEAM_MEMBERS).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-semibold text-stone-700 mb-0.5">Notes</label>
                <textarea rows={2} placeholder="Notes..." value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full text-xs px-2 py-1.5 rounded-xl bg-white border border-stone-300 text-stone-800 placeholder-stone-400 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30 resize-none" />
              </div>

              <button type="submit" className="w-full bg-[#006D5B] hover:bg-[#3A8F7B] text-white text-xs font-semibold py-2 rounded-xl transition-colors">
                Save Event
              </button>
              <button type="button" onClick={() => setSelectedDate(null)} className="w-full text-stone-500 text-xs font-semibold py-1 hover:text-stone-800 transition-colors">
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { userType } = useUser();

  // Mode and Team State
  const [mode, setMode] = useState<'personal' | 'team'>('personal');
  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0].id);

  // Data State
  const [tasks, setTasks] = useState<Task[]>([
    { id: '1', due_date: new Date().toISOString().split('T')[0], status: 'todo' },
    { id: '2', due_date: new Date().toISOString().split('T')[0], status: 'todo' },
    { id: '3', due_date: '2026-05-01', status: 'done' },
    { id: '4', due_date: '2026-05-02', status: 'done' },
    { id: '5', due_date: '2026-05-03', status: 'in_progress' },
    { id: '6', due_date: '2026-04-01', status: 'todo' }, // overdue
  ]);
  
  const [events, setEvents] = useState<CalendarEvent[]>([
    { id: 'e1', date: new Date().toISOString().split('T')[0], title: 'Midterm Prep', type: 'Exam', team_id: null },
    { id: 'e2', date: '2026-05-15', title: 'Sync', type: 'Meeting', team_id: 'tm1', assignee_id: 'u1' }
  ]);
  const [logs, setLogs] = useState<Activity[]>(initialActivity);
  
  // Animation triggers
  const [pulseStats, setPulseStats] = useState(false);

  useEffect(() => {
    // 1. Subscribe to Tasks for Stats
    const tasksChannel = supabase
      .channel('tasks-dashboard')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        (payload) => {
          setPulseStats(true);
          setTimeout(() => setPulseStats(false), 300);

          if (payload.eventType === 'INSERT') {
            setTasks(prev => [...prev, payload.new as Task]);
          } else if (payload.eventType === 'UPDATE') {
            setTasks(prev => prev.map(t => t.id === payload.new.id ? payload.new as Task : t));
          } else if (payload.eventType === 'DELETE') {
            setTasks(prev => prev.filter(t => t.id !== payload.old.id));
          }
        }
      ).subscribe();

    // 2. Subscribe to Activity Logs (scoped by team_id or user_id)
    const logsFilter = mode === 'team' ? `team_id=eq.${selectedTeamId}` : `user_id=eq.${CURRENT_USER.id}`;
    const activityChannel = supabase
      .channel(`activity-realtime-${mode}-${selectedTeamId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'activity_logs', filter: logsFilter },
        (payload) => {
          setLogs(prev => [{ ...payload.new, _animate: true } as Activity, ...prev].slice(0, 50));
        }
      ).subscribe();

    // 3. Subscribe to Calendar Events (scoped by team_id)
    const calendarFilter = mode === 'team' ? `team_id=eq.${selectedTeamId}` : `team_id=is.null`;
    const calendarChannel = supabase
      .channel(`calendar-realtime-${mode}-${selectedTeamId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'calendar_events', filter: calendarFilter },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setEvents(prev => [...prev, { ...payload.new, _animate: true } as CalendarEvent]);
            setTimeout(() => {
              setEvents(prev => prev.map(e => e.id === payload.new.id ? { ...e, _animate: false } : e));
            }, 400);
          } else if (payload.eventType === 'DELETE') {
            setEvents(prev => prev.filter(e => e.id !== payload.old.id));
          }
        }
      ).subscribe();

    return () => {
      supabase.removeChannel(tasksChannel);
      supabase.removeChannel(activityChannel);
      supabase.removeChannel(calendarChannel);
    };
  }, [mode, selectedTeamId]);

  const today = new Date().toISOString().split('T')[0];
  const stats = useMemo(() => ({
    today: tasks.filter(t => t.due_date === today).length,
    completed: tasks.filter(t => t.status === 'done').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    overdue: tasks.filter(t => t.due_date < today && t.status !== 'done').length,
  }), [tasks, today]);

  const summaryCards = [
    { id: '1', title: 'Tasks Today', count: stats.today, bg: 'bg-[#006D5B]', iconColor: 'text-white', bgIcon: 'bg-white/20', icon: Clock },
    { id: '2', title: 'Completed', count: stats.completed, bg: 'bg-[#52C1A3]', iconColor: 'text-white', bgIcon: 'bg-white/20', icon: CheckCircle2 },
    { id: '3', title: 'In Progress', count: stats.inProgress, bg: 'bg-[#F19A5C]', iconColor: 'text-white', bgIcon: 'bg-white/20', icon: PlayCircle },
    { id: '4', title: 'Overdue', count: stats.overdue, bg: 'bg-[#D66567]', iconColor: 'text-white', bgIcon: 'bg-white/20', icon: AlertCircle },
  ];

  // Derive filtered events/logs based on mode
  const currentEvents = useMemo(() => {
    return events.filter(e => mode === 'team' ? e.team_id === selectedTeamId : e.team_id == null);
  }, [events, mode, selectedTeamId]);

  const currentLogs = useMemo(() => {
    return logs.filter(l => mode === 'team' ? l.team_id === selectedTeamId : l.user_id === CURRENT_USER.id);
  }, [logs, mode, selectedTeamId]);
  
  const currentTimeline = mode === 'team' ? teamTimeline : personalTimeline;

  // Add event handler
  const handleAddEvent = (e: CalendarEvent) => {
    // In a real app this would be: supabase.from('calendar_events').insert({...e, team_id: mode === 'team' ? selectedTeamId : null})
    setEvents(prev => [...prev, { ...e, team_id: mode === 'team' ? selectedTeamId : null }]);
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#006D5B]">Good morning, Alex</h1>
          <p className="text-sm text-stone-500 font-medium mt-1">Here is your schedule and tasks for today.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* Mode Toggle */}
          <div className="flex bg-white border border-stone-200 p-1 rounded-xl">
            <button
              onClick={() => setMode('personal')}
              className={`px-4 py-1.5 text-sm font-bold rounded-lg transition-all ${
                mode === 'personal' ? 'bg-[#006D5B] text-white shadow-sm' : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Personal
            </button>
            <button
              onClick={() => setMode('team')}
              className={`px-4 py-1.5 text-sm font-bold rounded-lg transition-all ${
                mode === 'team' ? 'bg-[#006D5B] text-white shadow-sm' : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Team
            </button>
          </div>

          {/* Team Selector */}
          {mode === 'team' && (
            <div className="relative">
              <select 
                value={selectedTeamId} 
                onChange={(e) => setSelectedTeamId(e.target.value)}
                className="appearance-none bg-white border border-stone-300 text-stone-800 px-4 py-2 pr-10 rounded-xl text-sm font-semibold outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30 transition-colors"
              >
                {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none" />
            </div>
          )}

          <button className="hidden sm:flex bg-[#006D5B] text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-[#3A8F7B] transition-colors shadow-sm">
            + Add New
          </button>
        </div>
      </div>

      {/* Row 1: Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {summaryCards.map(stat => (
          <div key={stat.id} className={`${stat.bg} rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 transition-all duration-200 relative overflow-hidden group`}>
            <div className="flex justify-between items-start relative z-10">
              <div className={`p-2 rounded-xl ${stat.bgIcon}`}>
                <stat.icon size={20} className={stat.iconColor} />
              </div>
              <div className="bg-white/20 text-white text-xs font-semibold rounded-full px-2 py-0.5">
                New
              </div>
            </div>
            <div className="mt-4 relative z-10">
              <div className={`text-4xl font-black text-white ${pulseStats ? 'animate-scale-pulse' : ''}`}>
                {stat.count}
              </div>
              <div className="text-sm font-semibold text-white/90 mt-1">{stat.title}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 xl:gap-6">
        {/* TaskStatsCard */}
        <div className="bg-[#006D5B] rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between overflow-hidden relative group xl:col-span-1 border border-[#006D5B]">
          <div>
            <h3 className="text-sm font-bold text-white">Task Completion</h3>
            <p className="text-xs text-white/80 mt-1 font-medium">You are doing great this week!</p>
          </div>
          <div className="flex-1 flex items-center justify-center py-4">
            <ProgressRing percentage={stats.completed > 0 ? Math.round((stats.completed / (stats.completed + stats.inProgress + stats.today)) * 100) || 0 : 0} />
          </div>
          <div className="flex justify-between items-center text-sm font-semibold text-white bg-white/20 rounded-xl p-3 border border-transparent">
            <span className={pulseStats ? 'animate-scale-pulse' : ''}>{stats.completed} Completed</span>
            <span className={pulseStats ? 'animate-scale-pulse' : ''}>{stats.inProgress + stats.today} Remaining</span>
          </div>
        </div>

        {/* ImportantTasksCard */}
        <div className="bg-white rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-80 xl:col-span-1 border border-stone-200" style={{ flex: 1.6 }}>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold text-[#006D5B]">Important Tasks</h3>
            <button 
              onClick={() => navigate('/tasks')}
              className="text-xs text-[#006D5B] font-bold hover:bg-[#006D5B]/10 px-2 py-1 rounded-lg transition-colors"
            >
              View All
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {initialTasks.map(task => (
              <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl border border-stone-200 hover:border-[#006D5B]/30 hover:bg-[#006D5B]/5 transition-colors group cursor-pointer bg-white">
                <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                  task.priority === 'critical' ? 'bg-[#D66567]' : 
                  task.priority === 'high' ? 'bg-[#F19A5C]' : 
                  task.priority === 'medium' ? 'bg-amber-400' : 'bg-stone-300'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-stone-800 truncate group-hover:text-[#006D5B] transition-colors">{task.title}</div>
                  <div className="text-xs text-stone-500 font-medium mt-0.5">{task.time}</div>
                </div>
                <div className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wide text-white ${
                  task.priority === 'critical' ? 'bg-[#D66567]' : 
                  task.priority === 'high' ? 'bg-[#F19A5C]' : 
                  task.priority === 'medium' ? 'bg-amber-400' : 'bg-stone-300 !text-stone-700'
                }`}>
                  {task.priority}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* TeamsCard */}
        <div className="bg-white rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 transition-all duration-200 flex flex-col xl:col-span-1 h-80 border border-stone-200">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold text-[#006D5B]">My Teams</h3>
            <button className="p-1 hover:bg-[#006D5B]/10 rounded-lg text-stone-500 transition-colors"><MoreHorizontal size={16} /></button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {teams.map(team => (
              <div 
                key={team.id} 
                onClick={() => navigate(`/tasks?teamId=${team.id}`)}
                className="flex items-center justify-between p-3 rounded-xl bg-white hover:bg-[#006D5B]/5 transition-colors cursor-pointer border border-stone-200"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${team.color}`}>
                    <Users size={18} />
                  </div>
                  <div className="text-sm font-semibold text-stone-800">{team.name}</div>
                </div>
                <div className="flex -space-x-2">
                  {team.members.map((m, i) => (
                    <div key={i} className="w-7 h-7 rounded-full bg-stone-800 border-2 border-white flex items-center justify-center text-[10px] font-bold text-white z-10">
                      {m}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 xl:gap-6">
        <div className="h-80">
          <CalendarCard events={currentEvents} onAddEvent={handleAddEvent} mode={mode} userType={userType} />
        </div>
        
        {/* TimelineCard */}
        <div className="bg-white rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-80 xl:col-span-1 border border-stone-200" style={{ flex: 1.8 }}>
          <h3 className="text-sm font-bold text-[#006D5B] mb-4">
            {mode === 'team' ? 'Team Timeline' : "Today's Timeline"}
          </h3>
          <div className="flex-1 overflow-y-auto pr-2 relative custom-scrollbar">
            <div className="absolute left-10 top-2 bottom-2 w-0.5 bg-stone-200"></div>
            <div className="space-y-4 relative">
              {currentTimeline.map(item => (
                <div key={item.id} className="flex items-start gap-4 group">
                  <div className="w-12 text-right pt-1 flex-shrink-0">
                    <span className="text-xs font-bold text-stone-500">{item.time}</span>
                  </div>
                  <div className={`w-3 h-3 rounded-full mt-1.5 flex-shrink-0 relative z-10 ring-4 ring-white ${item.color}`} />
                  <div className="flex-1 bg-white p-3 rounded-xl border border-stone-200 group-hover:border-[#006D5B]/30 group-hover:bg-[#006D5B]/5 transition-colors">
                    <div className="text-sm font-semibold text-stone-800">{item.title}</div>
                    <div className="text-xs text-stone-500 font-medium mt-1">{item.location}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ActivityLogCard */}
        <div className="bg-white rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-80 xl:col-span-1 border border-stone-200">
          <h3 className="text-sm font-bold text-[#006D5B] mb-4">
            {mode === 'team' ? 'Team Activity' : 'Recent Activity'}
          </h3>
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar relative">
            {currentLogs.length > 0 ? currentLogs.map((item, idx) => (
              <div 
                key={item.id + idx} 
                className={`flex gap-3 text-sm ${item._animate ? 'animate-fade-slide-up' : ''}`}
                onAnimationEnd={() => {
                  setLogs(prev => prev.map(l => l.id === item.id ? { ...l, _animate: false } : l));
                }}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 mt-0.5 ${item.bg}`}>
                  {item.user_initials}
                </div>
                <div>
                  <p className="text-stone-800">
                    <span className="font-bold">{mode === 'team' ? item.user_name : 'You'}</span>{' '}
                    <span className="text-stone-500">{item.action}</span>{' '}
                    <span className="font-semibold text-stone-800">{item.target}</span>
                  </p>
                  <p className="text-xs text-stone-500 font-medium mt-1">{item.time}</p>
                </div>
              </div>
            )) : (
              <p className="text-xs font-medium text-stone-500 italic">No recent activity.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
