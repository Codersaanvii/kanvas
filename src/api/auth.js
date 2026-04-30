import { supabase } from '../lib/supabase'

// --- SIGN UP (Email + Password) ---
// Pass mode: 'student' | 'professional', full_name, username
export async function signUp({ email, password, fullName, username, mode }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, username, mode },
    },
  })
  // The DB trigger auto-creates the profile row on success
  return { data, error }
}

// --- SIGN IN ---
export async function signIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

// --- GOOGLE OAUTH ---
export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  })
  return { data, error }
}

// --- SIGN OUT ---
export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

// --- GET CURRENT SESSION ---
export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession()
  return { session, error }
}

// --- AUTH STATE LISTENER (put in App.jsx or AuthContext) ---
// Returns an unsubscribe function — call it on component unmount
export function onAuthStateChange(callback) {
  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    (event, session) => callback(event, session)
  )
  return () => subscription.unsubscribe()
}

// --- GET / UPDATE PROFILE ---
export async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  return { data, error }
}

export async function updateProfile(userId, updates) {
  // updates: { full_name, username, avatar_url, avatar_config, mode }
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single()
  return { data, error }
}