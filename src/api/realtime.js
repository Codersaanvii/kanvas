import { supabase } from '../lib/supabase'

// =============================================
// KANBAN BOARD: Listen to all task changes
// Call in the Board component. Returns unsubscribe fn.
//
// Usage:
//   const unsub = subscribeToBoard(boardId, {
//     onInsert: (task) => addTaskToState(task),
//     onUpdate: (task) => updateTaskInState(task),
//     onDelete: ({ id }) => removeTaskFromState(id),
//   })
//   // On unmount: unsub()
// =============================================
export function subscribeToBoard(boardId, { onInsert, onUpdate, onDelete }) {
  const channel = supabase
    .channel(`board:${boardId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'tasks',
        filter: `board_id=eq.${boardId}`,
      },
      (payload) => onInsert && onInsert(payload.new)
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'tasks',
        filter: `board_id=eq.${boardId}`,
      },
      (payload) => onUpdate && onUpdate(payload.new)
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'tasks',
        filter: `board_id=eq.${boardId}`,
      },
      (payload) => onDelete && onDelete(payload.old)
    )
    .subscribe()

  // Return cleanup function
  return () => supabase.removeChannel(channel)
}

// =============================================
// ACTIVITY FEED: Listen for new log entries
// =============================================
export function subscribeToActivityFeed(boardId, onNewActivity) {
  const channel = supabase
    .channel(`activity:${boardId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'activity_logs',
        filter: `board_id=eq.${boardId}`,
      },
      (payload) => onNewActivity(payload.new)
    )
    .subscribe()

  return () => supabase.removeChannel(channel)
}

// =============================================
// PRESENCE: Show who's online on the board
// (Uses Supabase Realtime Presence, not CDC)
// =============================================
export function useBoardPresence(boardId, currentUser) {
  const channel = supabase.channel(`presence:${boardId}`, {
    config: { presence: { key: currentUser.id } },
  })

  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState()
      // state is { userId: [{ user_id, username, avatar_url }] }
      return state
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({
          user_id: currentUser.id,
          username: currentUser.username,
          avatar_url: currentUser.avatar_url,
          online_at: new Date().toISOString(),
        })
      }
    })

  return () => supabase.removeChannel(channel)
}