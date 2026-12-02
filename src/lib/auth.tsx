import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getUser } from './api/core';
import { backend } from './backend';
import type { SessionUser } from './backend/types';
import { setActor } from './session';
import type { Role, UserProfile } from './types';

interface AuthState {
  loading: boolean;
  user: SessionUser | null;
  profile: UserProfile | null;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (u: SessionUser | null) => {
    if (!u) {
      setProfile(null);
      setActor(null);
      return;
    }
    const p = await getUser(u.uid).catch(() => null);
    setProfile(p);
    setActor(p ? { uid: p.uid, name: p.fullName, role: p.role } : null);
  }, []);

  useEffect(() => {
    return backend().auth.onChange(async (u) => {
      setUser(u);
      await loadProfile(u);
      setLoading(false);
    });
  }, [loadProfile]);

  const refreshProfile = useCallback(() => loadProfile(backend().auth.current()), [loadProfile]);

  const value = useMemo(() => ({ loading, user, profile, refreshProfile }), [loading, user, profile, refreshProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export function homeFor(role: Role) {
  return role === 'admin' ? '/admin' : role === 'lawyer' ? '/lawyer' : '/doctor';
}
