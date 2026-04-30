import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  MessageCircle, CheckSquare, Calendar as CalendarIcon, MoveRight,
  MoreHorizontal, Plus, Trash2, X, ChevronDown,
  Timer, Pause, Play
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useTimer } from '../context/TimerContext';
import { useUser } from '../context/UserContext';
import { TASK_CATEGORIES } from '../lib/constants';
import { useNavigate } from 'react-router-dom';

type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'done';
type Priority = 'critical' | 'high' | 'medium' | 'low';
type Mode = 'personal' | 'team';

interface Task {
  id: string;
  title: string;
  description: string;
  due_date: string;
  priority: Priority;
  category: string;
  status: TaskStatus;
  assigneeId?: string;
  team_id?: string;
  comments: number;
  subtasks: { total: number; completed: number };
  _animate?: 'in' | 'out' | 'flash' | null;
}

interface TeamMember {
  id: string;
  name: string;
  initials: string;
  color: string;
}

// Teams and members are loaded from Supabase at runtime

// Tasks are loaded from Supabase at runtime

const COLUMNS: { id: TaskStatus; title: string }[] = [
  { id: 'backlog', title: 'Backlog' },
  { id: 'todo', title: 'To-Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'done', title: 'Done' }
];

const PRIORITY_WEIGHTS: Record<Priority, number> = {
  critical: 1, high: 2, medium: 3, low: 4
};

const CATEGORY_COLORS: Record<string, string> = {
  Diagnostics: 'bg-sky-100 text-sky-700',
  Admin: 'bg-stone-100 text-stone-700',
  Research: 'bg-emerald-100 text-emerald-700',
  Personal: 'bg-teal-100 text-teal-700',
  Design: 'bg-fuchsia-100 text-fuchsia-700',
  Backend: 'bg-slate-100 text-slate-700',
  Marketing: 'bg-orange-100 text-orange-700'
};

const formatDuration = (seconds: number) => {
  if (seconds < 60) return `${seconds}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
};

function KanbanCard({ 
  task, mode, onDragStart, onMove, onEdit, onDelete 
}: { 
  task: Task; mode: Mode; onDragStart: (e: React.DragEvent, taskId: string) => void; 
  onMove: (taskId: string, targetStatus: TaskStatus) => void;
  onEdit: (task: Task) => void; onDelete: (taskId: string) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { timer, startTimer, pauseTimer, timeLog, lastSession } = useTimer();

  const isTimerActive = timer.taskId === task.id;
  const isTimerRunning = isTimerActive && timer.isRunning;
  const isTimerPaused = isTimerActive && !timer.isRunning;

  const priorityColor = 
    task.priority === 'critical' ? 'bg-[#D66567]' :
    task.priority === 'high' ? 'bg-[#F19A5C]' : 
    task.priority === 'medium' ? 'bg-amber-400' : 'bg-stone-300';
    
  const priorityBorder = 
    task.priority === 'critical' ? 'border-l-[#D66567]' :
    task.priority === 'high' ? 'border-l-[#F19A5C]' : 
    task.priority === 'medium' ? 'border-l-amber-400' : 'border-l-stone-300';

  const priorityBadge = 
    task.priority === 'critical' ? 'bg-[#D66567] text-white' :
    task.priority === 'high' ? 'bg-[#F19A5C] text-white' : 
    task.priority === 'medium' ? 'bg-amber-400 text-white' : 'bg-stone-300 text-stone-700';

  const categoryColor = CATEGORY_COLORS[task.category] || 'bg-stone-100 text-stone-700';

const today = new Date().toISOString().split('T')[0];
   const isOverdue = task.due_date < today;

   const dateColor = isOverdue ? 'text-[#D66567] font-semibold' : 'text-stone-500 font-medium';

  const handleNextStatus = (e: React.MouseEvent) => {
    e.stopPropagation();
    const currentIndex = COLUMNS.findIndex(c => c.id === task.status);
    if (currentIndex < COLUMNS.length - 1) {
      onMove(task.id, COLUMNS[currentIndex + 1].id);
      setFlipped(false);
    }
  };

  const handleTimerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isTimerRunning) {
      pauseTimer();
    } else if (timer.taskId && timer.taskId !== task.id) {
      if (window.confirm(`Stop timer for current task and start this one?`)) {
        startTimer(task.id, task.title, priorityColor);
      }
    } else {
      startTimer(task.id, task.title, priorityColor);
    }
  };

  const assignee = task.assigneeId ? TEAM_MEMBERS[task.assigneeId] : null;

  // Animation classes
  let animationClass = '';
  if (task._animate === 'in') animationClass = 'animate-fade-slide-up';
  if (task._animate === 'out') animationClass = 'opacity-0 scale-95 transition-all duration-200';
  if (task._animate === 'flash') animationClass = 'ring-2 ring-primary transition-all duration-[1500ms]';

  // Timer ring classes
  let ringClass = 'border-stone-200';
  if (isTimerRunning) {
    ringClass = 'ring-2 ring-[#52C1A3] ring-offset-2 border-transparent [animation:ring-pulse_2s_ease-in-out_infinite]';
  } else if (isTimerPaused) {
    ringClass = 'ring-2 ring-[#52C1A3]/40 ring-offset-2 border-transparent';
  }

  return (
    <div 
      draggable
      onDragStart={(e) => {
        if (flipped || menuOpen) { e.preventDefault(); return; }
        onDragStart(e, task.id);
      }}
      className={`relative w-full h-40 perspective-1000 mb-3 cursor-grab active:cursor-grabbing group ${animationClass}`}
    >
      <div 
        className={`w-full h-full transition-transform duration-500 transform-style-3d ${flipped ? 'rotate-y-180' : ''}`}
        onClick={() => !menuOpen && setFlipped(!flipped)}
      >
        {/* Front Face */}
        <div className={`absolute inset-0 bg-white rounded-2xl p-4 shadow-sm hover:shadow-md border border-l-4 ${priorityBorder} backface-hidden flex flex-col transition-all ${ringClass}`}>
          <div className="flex justify-between items-start mb-2">
            <div className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${categoryColor}`}>
              {task.category}
            </div>
            
            <div className="flex items-center gap-1.5">
              {/* Menu Button */}
              <div className="relative ml-1">
                <button 
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
                  className="p-1 rounded text-stone-400 hover:text-[#006D5B] hover:bg-[#006D5B]/5 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <MoreHorizontal size={14} />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-6 w-28 bg-white rounded-xl shadow-lg border border-stone-200 py-1 z-20">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onEdit(task); }}
                      className="w-full text-left px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-[#006D5B]/5 hover:text-[#006D5B]"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDelete(task.id); }}
                      className="w-full text-left px-3 py-1.5 text-xs font-semibold text-[#D66567] hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <h4 className="text-sm font-semibold text-stone-900 mb-auto line-clamp-2">{task.title}</h4>
          
          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-2">
              <button
                onClick={handleTimerClick}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                  isTimerRunning ? 'bg-[#006D5B] text-white animate-pulse' :
                  isTimerPaused ? 'bg-[#006D5B] text-white' :
                  'bg-stone-100 text-stone-500 hover:bg-[#006D5B] hover:text-white'
                }`}
              >
                {isTimerRunning ? <Pause size={14} className="fill-current" /> : 
                 isTimerPaused ? <Play size={14} className="fill-current" /> : 
                 <Timer size={14} />}
              </button>
              
              <div className={`flex items-center gap-1.5 text-xs ${dateColor}`}>
                <CalendarIcon size={14} />
                {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </div>
            </div>
            
            {mode === 'team' && (
              assignee ? (
                <div className={`w-6 h-6 rounded-full ${assignee.color} text-white flex items-center justify-center text-[10px] font-bold`} title={assignee.name}>
                  {assignee.initials}
                </div>
              ) : (
                <button 
                  onClick={(e) => { e.stopPropagation(); onEdit(task); }}
                  className="text-[10px] font-bold px-2 py-1 rounded-md bg-stone-100 text-stone-600 hover:bg-[#006D5B]/10 hover:text-[#006D5B]"
                >
                  Assign
                </button>
              )
            )}
          </div>
        </div>

        {/* Back Face */}
        <div className="absolute inset-0 bg-white border border-stone-200 text-stone-800 rounded-2xl p-4 shadow-sm backface-hidden rotate-y-180 flex flex-col">
          <div className="flex justify-between items-start mb-2">
            <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${priorityBadge}`}>
              {task.priority}
            </div>
            <div className="flex gap-3 text-stone-500 text-xs font-medium">
              <span className="flex items-center gap-1"><CheckSquare size={14}/> {task.subtasks.completed}/{task.subtasks.total}</span>
              <span className="flex items-center gap-1"><MessageCircle size={14}/> {task.comments}</span>
            </div>
          </div>
          
          <p className="text-xs text-stone-600 line-clamp-2 mb-2 leading-relaxed">{task.description}</p>
          
          <div className="mt-auto pt-2 border-t border-stone-100 flex justify-between items-end">
            <div className="flex flex-col">
              <span className="text-[10px] text-stone-500 font-bold uppercase mb-0.5">Time Spent</span>
              <div className="flex items-end gap-2">
                <span className="text-sm font-bold text-[#006D5B]">{formatDuration(timeLog[task.id] ?? 0)}</span>
                <span className="text-[10px] text-stone-400 font-medium mb-[1px]">Last: {lastSession[task.id] ? formatDuration(lastSession[task.id]) : '—'}</span>
              </div>
            </div>

            {task.status !== 'done' && (
              <button 
                onClick={handleNextStatus}
                className="flex items-center gap-1.5 text-xs font-bold bg-[#006D5B]/10 text-[#006D5B] px-3 py-1.5 rounded-lg hover:bg-[#006D5B] hover:text-white transition-colors ml-2"
              >
                Move <MoveRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Kanban() {
  const [searchParams] = useSearchParams();
  const initialTeamId = searchParams.get('teamId');
  const { userType, user, isLoading } = useUser();
  const navigate = useNavigate();

  const currentUserId = user?.id ?? null;

  const [tasks, setTasks] = useState<Task[]>([]);
  const [teams, setTeams] = useState<{ id: string; name: string }[]>([]);
  const [mode, setMode] = useState<Mode>(initialTeamId ? 'team' : 'personal');
  const [selectedTeamId, setSelectedTeamId] = useState<string>(initialTeamId || '');
  const [onlineMembers, setOnlineMembers] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [tasksLoading, setTasksLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<Task>>({});
  const [saveError, setSaveError] = useState<string | null>(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!user && !isLoading) {
      navigate('/login');
    }
  }, [user, isLoading, navigate]);

  if (isLoading || !user) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#006D5B]"></div>
      </div>
    );
  }

  // Load teams from Supabase
  useEffect(() => {
    if (!currentUserId) return;
    supabase
      .from('teams')
      .select('id, name')
      .or(`owner_id.eq.${currentUserId},team_members.user_id.eq.${currentUserId}`)
      .then(({ data }) => {
        if (data && data.length > 0) {
          setTeams(data);
          if (!selectedTeamId) setSelectedTeamId(data[0].id);
        }
      });
  }, [currentUserId]);

  // Load tasks from Supabase
  useEffect(() => {
    if (!currentUserId) return;
    setTasksLoading(true);
    const query = mode === 'personal'
      ? supabase.from('tasks').select('*').eq('user_id', currentUserId)
      : supabase.from('tasks').select('*').eq('team_id', selectedTeamId);
    query.order('position', { ascending: true }).then(({ data }) => {
      if (data) setTasks(data as Task[]);
      setTasksLoading(false);
    });
  }, [currentUserId, mode, selectedTeamId]);

  // Realtime Subscriptions
  useEffect(() => {
    if (!currentUserId) return;
    const filterCond = mode === 'team' ? `team_id=eq.${selectedTeamId}` : `assignee_id=eq.${currentUserId}`;
    
    const tasksChannel = supabase
      .channel('tasks-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: filterCond },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setTasks(prev => [...prev, { ...payload.new, _animate: 'in' } as Task]);
            setTimeout(() => {
              setTasks(prev => prev.map(t => t.id === payload.new.id ? { ...t, _animate: null } : t));
            }, 300);
          }
          if (payload.eventType === 'UPDATE') {
            const updatedTask = payload.new as Task;
            setTasks(prev => {
              const oldTask = prev.find(t => t.id === updatedTask.id);
              const statusChanged = oldTask && oldTask.status !== updatedTask.status;
              return prev.map(t => t.id === updatedTask.id ? { ...updatedTask, _animate: statusChanged ? 'flash' : null } : t);
            });
            setTimeout(() => {
              setTasks(prev => prev.map(t => t.id === updatedTask.id ? { ...t, _animate: null } : t));
            }, 1500);
          }
          if (payload.eventType === 'DELETE') {
            setTasks(prev => prev.map(t => t.id === payload.old.id ? { ...t, _animate: 'out' } : t));
            setTimeout(() => {
              setTasks(prev => prev.filter(t => t.id !== payload.old.id));
            }, 200);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(tasksChannel);
    };
  }, [mode, selectedTeamId]);

  // Presence Subscription
  useEffect(() => {
    if (mode !== 'team' || !currentUserId) return;
    
    const presenceChannel = supabase.channel(`team-presence-${selectedTeamId}`, {
      config: { presence: { key: currentUserId } }
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const onlineUsers = Object.values(state).flat();
        setOnlineMembers(onlineUsers);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            userId: currentUserId,
            onlineAt: new Date().toISOString(),
          });
        }
      });

    return () => {
      supabase.removeChannel(presenceChannel);
    };
  }, [mode, selectedTeamId, currentUserId]);

  // Tasks are already filtered by the Supabase query above
  const filteredTasks = useMemo(() => {
    return [...tasks].sort((a, b) => PRIORITY_WEIGHTS[a.priority] - PRIORITY_WEIGHTS[b.priority]);
  }, [tasks]);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    if (!taskId) return;
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: targetStatus } : t));
  };

  const handleMove = (taskId: string, targetStatus: TaskStatus) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: targetStatus } : t));
  };

  const openNewTaskModal = () => {
    setEditingTask(null);
    const availableCategories = TASK_CATEGORIES[userType] || TASK_CATEGORIES.student;
    setFormData({
      title: '', description: '', priority: 'medium', category: availableCategories[0], 
      due_date: new Date().toISOString().split('T')[0], status: 'backlog',
      assigneeId: mode === 'personal' ? CURRENT_USER.id : undefined,
      team_id: mode === 'team' ? selectedTeamId : undefined,
      comments: 0, subtasks: { total: 0, completed: 0 }
    });
    setIsModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormData(task);
    setIsModalOpen(true);
  };

  const confirmDelete = (taskId: string) => {
    setTaskToDelete(taskId);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!taskToDelete) return;
    // Optimistic UI
    setTasks(prev => prev.filter(t => t.id !== taskToDelete));
    setIsDeleteOpen(false);
    // Persist to Supabase
    const { error } = await supabase.from('tasks').delete().eq('id', taskToDelete);
    if (error) {
      console.error('Delete failed:', error.message);
      // Note: realtime will re-sync if needed
    }
    setTaskToDelete(null);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);

    if (editingTask) {
      const updates = {
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        status: formData.status,
        due_date: formData.due_date || null,
        category: formData.category,
      };
      const { error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', editingTask.id);
      if (error) {
        console.error('Update failed:', error.message);
        setSaveError(`Failed to update task: ${error.message}`);
        setSaving(false);
        return;
      }
      setTasks(prev => prev.map(t => t.id === editingTask.id ? { ...t, ...formData } as Task : t));
    } else {
      if (!currentUserId) {
        setSaveError('You must be logged in to create tasks. Please refresh the page.');
        setSaving(false);
        return;
      }
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          title: formData.title,
          description: formData.description || '',
          priority: formData.priority || 'medium',
          status: formData.status || 'backlog',
          due_date: formData.due_date || null,
          category: formData.category,
          user_id: currentUserId,
          team_id: mode === 'team' ? selectedTeamId : null,
          position: 0,
        })
        .select()
        .single();
      if (error) {
        console.error('Insert failed:', error.message, error.details, error.hint);
        setSaveError(`Failed to create task: ${error.message}`);
        setSaving(false);
        return;
      }
      const newTask = {
        ...formData,
        id: data.id,
        comments: 0,
        subtasks: { total: 0, completed: 0 },
        _animate: 'in' as const,
      } as Task;
      setTasks(prev => [...prev, newTask]);
      setTimeout(() => {
        setTasks(prev => prev.map(t => t.id === data.id ? { ...t, _animate: null } : t));
      }, 300);
    }

    setSaving(false);
    setIsModalOpen(false);
  };

  return (
    <div className="h-full flex flex-col max-w-[1600px] mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#006D5B]">Tasks Board</h1>
          <p className="text-sm text-stone-500 font-medium mt-1">Manage your workflow seamlessly.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Presence Stack */}
          {mode === 'team' && onlineMembers.length > 0 && (
            <div className="flex items-center gap-2 mr-2">
              <div className="flex -space-x-2 mr-1">
                {onlineMembers.slice(0, 5).map((member, i) => (
                  <div key={i} className="relative group cursor-pointer">
                    <div className={`w-7 h-7 rounded-full border-2 border-cream flex items-center justify-center text-[10px] font-bold text-white z-10 ${member.avatarColor}`}>
                      {member.initials}
                    </div>
                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#006D5B] border-2 border-cream rounded-full z-20"></div>
                    
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-stone-800 text-white text-[10px] font-semibold rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                      {member.name}
                    </div>
                  </div>
                ))}
              </div>
              <span className="text-xs font-semibold text-stone-500">{onlineMembers.length} online</span>
            </div>
          )}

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
                {teams.length > 0
                  ? teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)
                  : <option value="">No teams yet</option>
                }
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none" />
            </div>
          )}

          <button 
            onClick={openNewTaskModal}
            className="bg-[#006D5B] hover:bg-[#3A8F7B] text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm"
          >
            <Plus size={16} /> New Task
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-4 gap-4 pb-4">
        {COLUMNS.map(column => {
          const columnTasks = filteredTasks.filter(t => t.status === column.id);
          
          return (
            <div 
              key={column.id}
              className="bg-white/60 border border-stone-200 rounded-2xl flex flex-col shadow-sm min-h-[500px]"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, column.id)}
            >
              <div className="p-4 flex justify-between items-center bg-[#006D5B] text-white rounded-t-2xl rounded-b-xl border-b border-[#006D5B]/20">
                <h3 className="text-sm font-bold">{column.title}</h3>
                <div className="w-6 h-6 rounded-full bg-white/20 text-xs font-bold text-white flex items-center justify-center">
                  {columnTasks.length}
                </div>
              </div>
              
              <div className="flex-1 p-3 overflow-y-auto custom-scrollbar">
                {columnTasks.map(task => (
                  <KanbanCard 
                    key={task.id} 
                    task={task} 
                    mode={mode}
                    onDragStart={handleDragStart} 
                    onMove={handleMove}
                    onEdit={openEditModal}
                    onDelete={confirmDelete}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 m-4 max-h-[90vh] overflow-y-auto custom-scrollbar border border-stone-200">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-stone-400 hover:text-stone-800 transition-colors">
              <X size={20} />
            </button>
            <h2 className="text-xl font-black text-[#006D5B] mb-6">{editingTask ? 'Edit Task' : 'Create Task'}</h2>
            
            <form onSubmit={handleSaveTask} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1">Title</label>
                <input required type="text" value={formData.title || ''} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full px-4 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-800 placeholder-stone-400 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30" />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1">Description</label>
                <textarea rows={3} value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full px-4 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-800 placeholder-stone-400 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30 resize-none" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1">Priority</label>
                  <select value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value as Priority})} className="w-full px-4 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-800 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1">Due Date</label>
                  <input required type="date" value={formData.due_date || ''} onChange={e => setFormData({...formData, due_date: e.target.value})} className="w-full px-4 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-800 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-1">Category</label>
                  <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full px-4 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-800 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30">
                    {(TASK_CATEGORIES[userType] || TASK_CATEGORIES.student).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                {mode === 'team' && (
                  <div>
                    <label className="block text-sm font-semibold text-stone-700 mb-1">Assign To</label>
                    <select value={formData.assigneeId || ''} onChange={e => setFormData({...formData, assigneeId: e.target.value || undefined})} className="w-full px-4 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-800 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30">
                      <option value="">Unassigned</option>
                      {Object.values(TEAM_MEMBERS).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </select>
                  </div>
                )}
              </div>

              {saveError && (
                <div className="mt-2 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 font-medium">
                  {saveError}
                </div>
              )}

              <div className="pt-4 mt-2 flex gap-3">
                <button type="button" onClick={() => { setIsModalOpen(false); setSaveError(null); }} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#006D5B] hover:bg-[#3A8F7B] transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed">
                  {saving ? 'Saving...' : editingTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsDeleteOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 m-4 text-center border border-stone-200">
            <div className="w-12 h-12 bg-[#D66567]/10 text-[#D66567] rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={24} />
            </div>
            <h3 className="text-lg font-bold text-stone-800 mb-2">Delete this task?</h3>
            <p className="text-sm text-stone-500 mb-6">This action cannot be undone. Are you sure you want to permanently delete this task?</p>
            <div className="flex gap-3">
              <button onClick={() => setIsDeleteOpen(false)} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors">Cancel</button>
              <button onClick={handleDelete} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#D66567] hover:bg-[#c45558] transition-colors shadow-sm">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
