import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { registerUnauthorizedHandler } from '@/lib/api';
import { authService } from '@/services/auth.service';
import type { AuthUser } from '@/types';

const USER_METADATA_KEY = 'fmch_user_profile';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  sessionExpiredNotice: boolean;
  setAuthenticatedUser: (user: AuthUser) => void;
  clearSessionExpiredNotice: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredProfile(): AuthUser | null {
  try {
    const raw = window.sessionStorage.getItem(USER_METADATA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (
      parsed &&
      typeof parsed._id === 'string' &&
      typeof parsed.username === 'string' &&
      typeof parsed.email === 'string' &&
      (parsed.role === 'aww' || parsed.role === 'admin')
    ) {
      return {
        _id: parsed._id,
        username: parsed.username,
        email: parsed.email,
        role: parsed.role,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [user, setUser] = useState<AuthUser | null>(() => readStoredProfile());
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  const clearAuthState = useCallback((expired = false) => {
    setUser(null);
    setSessionExpiredNotice(expired);
    try {
      window.sessionStorage.removeItem(USER_METADATA_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearAuthState(true);
    });
  }, [clearAuthState]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    authService
      .getCurrentUser()
      .then((res) => {
        if (active && res.user) {
          setAuthenticatedUser(res.user);
        }
      })
      .catch(() => {
        // 401 interceptor handles clearing auth state
      });
    return () => {
      active = false;
    };
    // Run once on mount when cached profile exists
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setAuthenticatedUser = useCallback((nextUser: AuthUser) => {
    const safeProfile: AuthUser = {
      _id: nextUser._id,
      username: nextUser.username,
      email: nextUser.email,
      role: nextUser.role,
    };
    setUser(safeProfile);
    setSessionExpiredNotice(false);
    try {
      window.sessionStorage.setItem(USER_METADATA_KEY, JSON.stringify(safeProfile));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const clearSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      clearAuthState(false);
    }
  }, [clearAuthState]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        sessionExpiredNotice,
        setAuthenticatedUser,
        clearSessionExpiredNotice,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
