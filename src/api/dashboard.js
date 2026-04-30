import { supabase } from '../lib/supabase'

// --- WEEKLY TASK SNAPSHOT ---
// Returns: { total, completed, dueThisWeek }
export async function getWeeklySnapshot(boardId) {
  const weekFromNow = new Date()
  weekFromNow.setDate(weekFromNow.getDate() + 7)

  const { data, error } = await supabase
    .from('tasks')
    .select('id, status, due_date')
    .eq('board_id', boardId)

  if (error) return { data: null, error }

  const snapshot = {
    total: data.length,
    completed: data.filter(t => t.status === 'done').length,
    inProgress: data.filter(t => t.status === 'in_progress').length,
    dueThisWeek: data.filter(t => {
      if (!t.due_date) return false
      const due = new Date(t.due_date)
      return due <= weekFromNow && t.status !== 'done'
    }).length,
  }
  return { data: snapshot, error: null }
}

// --- ACTIVITY LOG FEED (paginated) ---
export async function getActivityLog(boardId, limit = 20, offset = 0) {
  const { data, error } = await supabase
    .from('activity_logs')
    .select(`
      *,
      actor:actor_id(id, username, avatar_url),
      task:task_id(id, title)
    `)
    .eq('board_id', boardId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)
  return { data, error }
}

// --- USER STATS FOR GAMIFICATION ---
export async function getUserStats(userId) {
  const [profileRes, badgesRes, tasksRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('points, username, avatar_url, mode')
      .eq('id', userId)
      .single(),
    supabase
      .from('badges')
      .select('*')
      .eq('user_id', userId)
      .order('awarded_at', { ascending: false }),
    supabase
      .from('tasks')
      .select('status')
      .eq('assignee_id', userId),
  ])

  return {
    profile: profileRes.data,
    badges: badgesRes.data,
    taskStats: {
      total: tasksRes.data?.length || 0,
      done: tasksRes.data?.filter(t => t.status === 'done').length || 0,
    },
    error: profileRes.error || badgesRes.error || tasksRes.error,
  }
}