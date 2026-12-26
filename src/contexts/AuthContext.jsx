import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

const DEMO_SESSION_KEY = 'khetpilot_demo_user_v1';

const DEMO_PERSONAS = {
  admin: { id: 'demo_admin', role: 'admin', full_name: 'Arvind Patidar (Owner)', email: 'owner@dhartiagri.demo', phone: '+919826012345', isDemo: true },
  staff: { id: 'demo_staff', role: 'staff', full_name: 'Priya Sharma (Office Desk)', email: 'staff@dhartiagri.demo', phone: '+919826012346', isDemo: true },
  operator: { id: 'op_01', operator_id: 'op_01', role: 'operator', full_name: 'Ramesh Patidar', email: 'operator@dhartiagri.demo', phone: '+919826100101', isDemo: true },
  farmer: { id: 'f_01', farmer_id: 'f_01', role: 'farmer', full_name: 'Govind Patidar', email: 'farmer@dhartiagri.demo', phone: '+919826200101', isDemo: true }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      let active = true;
      supabase.auth
        .getSession()
        .then(async ({ data: { session } }) => {
          if (!active) return;
          if (session?.user) {
            await loadSupabaseProfile(session.user);
          } else {
            setUser(null);
          }
        })
        .catch(() => {
          if (active) setUser(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        if (session?.user) {
          // Defer Supabase DB queries out of onAuthStateChange callback to avoid
          // @supabase/supabase-js v2 auth-lock deadlock during signInWithPassword().
          setTimeout(() => {
            if (active) loadSupabaseProfile(session.user);
          }, 0);
        } else {
          setUser(null);
        }
      });

      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    }

    // Demo session restore (ONLY when live Supabase is not configured)
    try {
      const savedRole = localStorage.getItem(DEMO_SESSION_KEY);
      if (savedRole && DEMO_PERSONAS[savedRole]) {
        setUser(DEMO_PERSONAS[savedRole]);
      }
    } catch {}
    setLoading(false);
  }, []);

  async function loadSupabaseProfile(authUser) {
    const withTimeout = (promise, ms = 8000) =>
      Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error('PROFILE_TIMEOUT')), ms))
      ]);

    try {
      const { data: profile } = await withTimeout(
        supabase
          .from('profiles')
          .select('id, role, full_name, phone, preferred_language')
          .eq('id', authUser.id)
          .maybeSingle()
      );

      // Gracefully check operator_applications (fails safely if migration 000008 isn't applied yet)
      let operatorApplication = null;
      try {
        const { data: appRow, error: appErr } = await supabase
          .from('operator_applications')
          .select('id, status, rejection_reason, reviewed_at, created_at')
          .eq('user_id', authUser.id)
          .maybeSingle();
        if (!appErr && appRow) {
          operatorApplication = appRow;
        }
      } catch {}

      // Load linked operator record for operator accounts (RLS scopes to own profile_id)
      let operator_id = null;
      let operator_code = null;
      if ((profile?.role || 'farmer') === 'operator') {
        try {
          const { data: opRow, error: opErr } = await supabase
            .from('operators')
            .select('id, operator_code')
            .eq('profile_id', authUser.id)
            .maybeSingle();
          if (!opErr && opRow) {
            operator_id = opRow.id;
            operator_code = opRow.operator_code || null;
          }
        } catch {}
      }

      // Load linked farmer record for farmer accounts (RLS scopes to own profile_id)
      let farmer_id = null;
      let farmer_code = null;
      let village_id = null;
      if ((profile?.role || 'farmer') === 'farmer') {
        try {
          const { data: fRow, error: fErr } = await supabase
            .from('farmers')
            .select('id, farmer_code, village_id')
            .eq('profile_id', authUser.id)
            .maybeSingle();
          if (!fErr && fRow) {
            farmer_id = fRow.id;
            farmer_code = fRow.farmer_code || null;
            village_id = fRow.village_id || null;
          }
        } catch {}
      }

      const resolved = {
        id: authUser.id,
        email: authUser.email,
        role: profile?.role || 'farmer',
        full_name: profile?.full_name || authUser.email?.split('@')[0] || 'User',
        phone: profile?.phone || '',
        preferred_language: profile?.preferred_language || 'hi',
        operator_id,
        operator_code,
        farmer_id,
        farmer_code,
        village_id,
        operatorApplication,
        isDemo: false
      };
      setUser(resolved);
      return resolved;
    } catch {
      const fallback = {
        id: authUser.id,
        email: authUser.email,
        role: 'farmer',
        full_name: authUser.email?.split('@')[0] || 'User',
        operator_id: null,
        operator_code: null,
        farmer_id: null,
        farmer_code: null,
        village_id: null,
        operatorApplication: null,
        isDemo: false
      };
      setUser(fallback);
      return fallback;
    }
  }

  async function refreshProfile() {
    if (isSupabaseConfigured && supabase) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        return await loadSupabaseProfile(session.user);
      }
      setUser(null);
      return null;
    }
    return user;
  }

  async function signIn(email, password) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.user) {
        return await loadSupabaseProfile(data.user);
      }
      return null;
    }
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  async function signUp({ email, password, fullName, phone, language = 'hi', requestedAccountType = 'farmer' }) {
    if (isSupabaseConfigured && supabase) {
      // Security: trigger handle_new_user strictly assigns role = 'farmer'.
      // Never trust frontend-selected role; only record 'farmer' | 'operator' as a
      // non-authoritative preference for Admin review in /admin/team.
      const safeRequest = requestedAccountType === 'operator' ? 'operator' : 'farmer';
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone,
            preferred_language: language,
            requested_account_type: safeRequest
          }
        }
      });
      if (error) throw error;
      return data;
    }
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  async function resetPassword(email) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`
      });
      if (error) throw error;
      return true;
    }
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  function enterDemoRole(role) {
    if (isSupabaseConfigured) return null; // Never allow demo bypass when live Supabase is connected
    const persona = DEMO_PERSONAS[role] || DEMO_PERSONAS.farmer;
    setUser(persona);
    try {
      localStorage.setItem(DEMO_SESSION_KEY, persona.role);
    } catch {}
    return persona;
  }

  async function signOut() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    try {
      localStorage.removeItem(DEMO_SESSION_KEY);
    } catch {}
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isSupabaseConfigured,
        signIn,
        signUp,
        resetPassword,
        signOut,
        refreshProfile,
        enterDemoRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
