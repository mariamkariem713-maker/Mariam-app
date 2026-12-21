import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { savePushToken, setHasRemotePush } from '../lib/notifications';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true); // true until the stored session is checked

  useEffect(() => {
    let mounted = true;

    // Restore the saved session from AsyncStorage on app start
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setLoading(false);
    });

    // Keep state in sync with sign in / sign out / token refresh
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      // Each returns { data, error }; screens show error.message
      signUp: (email, password) => supabase.auth.signUp({ email, password }),
      signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
      signOut: async () => {
        // Remove this phone's push token first, so the next person who logs in here
        // does not get the previous user's order notifications
        try {
          await savePushToken(null);
        } catch {
          // not critical (for example offline): log out anyway
        }
        setHasRemotePush(false);
        return supabase.auth.signOut();
      },
    }),
    [session, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
