import { supabase } from '../lib/supabase'

// --- GET ALL TASKS FOR A BOARD (grouped for Kanban) ---
export async function getTasksByBoard(boardId) {
  const { data, error } = await supabase
    .from('tasks')
    .select(`
      *,
      assignee:assignee_id(id, username, avatar_url, avatar_config),
      subtasks(id, title, is_done, position)
    `)
    .eq('board_id', boardId)
    .order('position', { ascending: true })
  return { data, error }
}

// --- CREATE TASK ---
export async function createTask({ boardId, title, description, priority, status, dueDate, assigneeId }) {
  const { data: { session } } = await supabase.auth.getSession()

  // Get max position in target column for ordering
  const { data: maxData } = await supabase
    .from('tasks')
    .select('position')
    .eq('board_id', boardId)
    .eq('status', status || 'todo')
    .order('position', { ascending: false })
    .limit(1)
    .single()

  const newPosition = maxData ? maxData.position + 1 : 0

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      board_id: boardId,
      title,
      description,
      priority: priority || 'medium',
      status: status || 'todo',
      position: newPosition,
      due_date: dueDate || null,
      assignee_id: assigneeId || null,
      created_by: session.user.id,
    })
    .select()
    .single()
  return { data, error }
}

// --- UPDATE TASK (general fields) ---
export async function updateTask(taskId, updates) {
  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', taskId)
    .select()
    .single()
  return { data, error }
}

// --- DRAG AND DROP: Move task to new column + reorder ---
// This is the critical function for @hello-pangea/dnd
// Call this in the onDragEnd handler
export async function moveTask({ taskId, newStatus, newPosition, boardId }) {
  // Update the moved task
  const { data, error } = await supabase
    .from('tasks')
    .update({ status: newStatus, position: newPosition })
    .eq('id', taskId)
    .select()
    .single()

  // Note: For full reordering of other cards in the column,
  // the frontend should call updateTaskPositions() below
  return { data, error }
}

// --- BATCH UPDATE POSITIONS (call after drag to reorder siblings) ---
// tasksArray: [{ id, position }]
export async function updateTaskPositions(tasksArray) {
  const updates = tasksArray.map(({ id, position }) =>
    supabase
      .from('tasks')
      .update({ position })
      .eq('id', id)
  )
  const results = await Promise.all(updates)
  const error = results.find(r => r.error)?.error || null
  return { error }
}

// --- DELETE TASK ---
export async function deleteTask(taskId) {
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
  return { error }
}

// --- SUBTASK TOGGLE ---
export async function toggleSubtask(subtaskId, isDone) {
  const { data, error } = await supabase
    .from('subtasks')
    .update({ is_done: isDone })
    .eq('id', subtaskId)
    .select()
    .single()
  return { data, error }
}

// --- ADD SUBTASK ---
export async function addSubtask(taskId, title) {
  const { data, error } = await supabase
    .from('subtasks')
    .insert({ task_id: taskId, title })
    .select()
    .single()
  return { data, error }
}