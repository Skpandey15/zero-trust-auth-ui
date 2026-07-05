import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { tokenStore } from '../api/tokenStore';
import { api, tryRefresh } from '../api/client';
import { decodeJwt } from '../api/jwt';
import type { TokenResponse, UserProfile } from '../api/types';

interface AuthState {
  authenticated: boolean;
  user: UserProfile | null;
  authorities: string[];
  loading: boolean;
  login: (email: string, password: string, otpCode?: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  has: (authority: string) => boolean;
}

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [access, setAccess] = useState<string | null>(tokenStore.getAccess());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Keep local state in sync with the shared token store (refresh, logout, etc.).
  useEffect(() => tokenStore.subscribe(() => setAccess(tokenStore.getAccess())), []);

  const refreshUser = useCallback(async () => {
    if (!tokenStore.getAccess()) {
      setUser(null);
      return;
    }
    try {
      setUser(await api<UserProfile>('/api/users/me'));
    } catch {
      setUser(null);
    }
  }, []);

  // On mount, restore the session from the httpOnly refresh cookie (silent refresh),
  // then load the profile. Runs once — login/logout drive updates thereafter.
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      if (!tokenStore.getAccess()) await tryRefresh();
      await refreshUser();
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string, otpCode?: string) => {
    const data = await api<TokenResponse>('/api/auth/login', {
      method: 'POST',
      auth: false,
      body: { email, password, otpCode: otpCode || undefined },
    });
    tokenStore.set(data.accessToken); // access token in memory; refresh set as a cookie
  }, []);

  const register = useCallback(
    async (email: string, password: string, displayName: string) => {
      await api('/api/auth/register', {
        method: 'POST',
        auth: false,
        body: { email, password, displayName },
      });
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      /* best effort — clear locally regardless */
    }
    tokenStore.clear();
    setUser(null);
  }, []);

  const authorities = useMemo(() => decodeJwt(access)?.authorities ?? [], [access]);

  const value: AuthState = {
    authenticated: !!access,
    user,
    authorities,
    loading,
    login,
    register,
    logout,
    refreshUser,
    has: (a: string) => authorities.includes(a),
  };

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
