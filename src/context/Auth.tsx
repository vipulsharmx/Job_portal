import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, tokenStore } from '@/lib/api';
import type { Company, User } from '@/lib/types';

interface AuthState {
  user: User | null;
  company: Company | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: Record<string, unknown>) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
  setUser: (u: User) => void;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(!!tokenStore.get());

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) { setUser(null); setCompany(null); setLoading(false); return; }
    try {
      const r = await api<{ user: User; company: Company | null }>('/auth/me');
      setUser(r.user); setCompany(r.company);
    } catch {
      tokenStore.clear(); setUser(null); setCompany(null);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const value = useMemo<AuthState>(() => ({
    user, company, loading, setUser, refresh,
    login: async (email, password) => {
      const r = await api<{ token: string; user: User }>('/auth/login', { method: 'POST', body: { email, password } });
      tokenStore.set(r.token); setUser(r.user);
      void refresh();
      return r.user;
    },
    register: async (data) => {
      const r = await api<{ token: string; user: User }>('/auth/register', { method: 'POST', body: data });
      tokenStore.set(r.token); setUser(r.user);
      void refresh();
      return r.user;
    },
    logout: () => { tokenStore.clear(); setUser(null); setCompany(null); },
  }), [user, company, loading, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}

export const homeFor = (role: string) => (role === 'employer' ? '/employer' : role === 'admin' ? '/admin' : '/dashboard');
