import { supabase } from '../lib/supabase'

// --- CREATE BOARD ---
// The DB trigger auto-adds creator as 'owner' in board_members
export async function createBoard({ name, description }) {
  const { data: { session } } = await supabase.auth.getSession()
  const { data, error } = await supabase
    .from('boards')
    .insert({ name, description, owner_id: session.user.id })
    .select()
    .single()
  return { data, error }
}

// --- GET ALL BOARDS FOR CURRENT USER ---
export async function getMyBoards() {
  const { data, error } = await supabase
    .from('boards')
    .select(`
      *,
      board_members!inner(user_id, role),
      profiles:owner_id(id, username, avatar_url)
    `)
    .eq('board_members.user_id', (await supabase.auth.getUser()).data.user.id)
    .order('created_at', { ascending: false })
  return { data, error }
}

// --- GET SINGLE BOARD WITH MEMBERS ---
export async function getBoard(boardId) {
  const { data, error } = await supabase
    .from('boards')
    .select(`
      *,
      board_members(
        role,
        profiles(id, username, full_name, avatar_url, avatar_config)
      )
    `)
    .eq('id', boardId)
    .single()
  return { data, error }
}

// --- INVITE MEMBER (by user ID) ---
export async function inviteMember(boardId, userId, role = 'editor') {
  const { data, error } = await supabase
    .from('board_members')
    .insert({ board_id: boardId, user_id: userId, role })
  return { data, error }
}

// --- REMOVE MEMBER ---
export async function removeMember(boardId, userId) {
  const { error } = await supabase
    .from('board_members')
    .delete()
    .eq('board_id', boardId)
    .eq('user_id', userId)
  return { error }
}

// --- DELETE BOARD ---
export async function deleteBoard(boardId) {
  const { error } = await supabase
    .from('boards')
    .delete()
    .eq('id', boardId)
  return { error }
}