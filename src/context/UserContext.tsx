import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { UserType } from '../lib/constants';

interface Profile {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  avatar_config: any | null;
  mode: UserType | null;
}

interface UserContextProps {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  userType: UserType;
  setUserType: (type: UserType) => Promise<void>;
  isLoading: boolean;
  refreshProfile: () => Promise<void>;
}

const UserContext = createContext<UserContextProps | undefined>(undefined);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userType, setUserTypeState] = useState<UserType>('student');
  const [isLoading, setIsLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url, avatar_config, mode')
      .eq('id', userId)
      .single();
    if (!error && data) {
      setProfile(data as Profile);
      if (data.mode === 'student' || data.mode === 'professional') {
        setUserTypeState(data.mode);
      }
    }
  };

  const refreshProfile = async () => {
    if (user?.id) await fetchProfile(user.id);
  };

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user?.id) {
        fetchProfile(session.user.id).finally(() => setIsLoading(false));
      } else {
        setIsLoading(false);
      }
    });

    // Listen for auth changes (login / logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user?.id) {
          fetchProfile(session.user.id);
        } else {
          setProfile(null);
          setUserTypeState('student');
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const setUserType = async (type: UserType) => {
    setUserTypeState(type);
    if (user?.id) {
      await supabase.from('profiles').update({ mode: type }).eq('id', user.id);
      setProfile(prev => prev ? { ...prev, mode: type } : prev);
    }
  };

  return (
    <UserContext.Provider value={{ user, session, profile, userType, setUserType, isLoading, refreshProfile }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
