import { supabase } from '@/services/supabase';
import type { AuthUser, Profile } from '@/types/database';
import { create } from 'zustand';

interface AuthState {
  user: AuthUser | null;
  profile: Profile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: (user: AuthUser | null) => void;
  setProfile: (profile: Profile | null) => void;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string, username: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: string | null }>;
  refreshSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => {
  supabase.auth.onAuthStateChange((event, session) => {
    if (session?.user) {
      const authUser: AuthUser = {
        id: session.user.id,
        email: session.user.email ?? '',
        user_metadata: session.user.user_metadata,
      };
      set({ user: authUser, isAuthenticated: true });
      get().refreshSession();
    } else if (event === 'SIGNED_OUT') {
      set({ user: null, profile: null, isAuthenticated: false });
    }
  });

  return {
    user: null,
    profile: null,
    isLoading: true,
    isAuthenticated: false,

  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setProfile: (profile) => set({ profile }),

  signIn: async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) return { error: error.message };
      if (data.user) {
        const authUser: AuthUser = {
          id: data.user.id,
          email: data.user.email ?? '',
          user_metadata: data.user.user_metadata,
        };
        set({ user: authUser, isAuthenticated: true });
        await get().refreshSession();
      }
      return { error: null };
    } catch (err) {
      return { error: (err as Error).message };
    }
  },

  signUp: async (email, password, fullName, username) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, username },
        },
      });
      if (error) return { error: error.message };
      if (data.user) {
        await supabase.from('profiles').insert({
          id: data.user.id,
          username,
          full_name: fullName,
          is_online: false,
        });
        const authUser: AuthUser = {
          id: data.user.id,
          email: data.user.email ?? '',
          user_metadata: data.user.user_metadata,
        };
        set({ user: authUser, isAuthenticated: true });
      }
      return { error: null };
    } catch (err) {
      return { error: (err as Error).message };
    }
  },

  signOut: async () => {
    const userId = get().user?.id;
    if (userId) {
      await supabase.from('profiles').update({ is_online: false, last_seen: new Date().toISOString() }).eq('id', userId);
    }
    await supabase.auth.signOut();
    set({ user: null, profile: null, isAuthenticated: false });
  },

  resetPassword: async (email) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'ejderchat://reset-password',
      });
      if (error) return { error: error.message };
      return { error: null };
    } catch (err) {
      return { error: (err as Error).message };
    }
  },

  updateProfile: async (updates) => {
    try {
      const userId = get().user?.id;
      if (!userId) return { error: 'Not authenticated' };
      const { error } = await supabase.from('profiles').update(updates).eq('id', userId);
      if (error) return { error: error.message };
      set((state) => ({
        profile: state.profile ? { ...state.profile, ...updates } : null,
      }));
      return { error: null };
    } catch (err) {
      return { error: (err as Error).message };
    }
  },

  refreshSession: async () => {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        const authUser: AuthUser = {
          id: data.session.user.id,
          email: data.session.user.email ?? '',
          user_metadata: data.session.user.user_metadata,
        };
        set({ user: authUser, isAuthenticated: true });

        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.session.user.id)
          .single();

        if (profileData) {
          set({ profile: profileData as Profile });
        }
      }
      set({ isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },
  };
});
