import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authApi } from '../api/authApi';
import {
  getStoredAuthToken,
  setStoredAuthToken,
  setUnauthorizedHandler,
} from '../api/httpClient';
import { AuthUser, LoginPayload, RegisterPayload } from '../types/auth';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoadingSession: boolean;
  isAuthenticating: boolean;
  justAuthenticated: boolean;
  clearJustAuthenticated: () => void;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  completeTour: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredAuthToken());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(() =>
    Boolean(getStoredAuthToken())
  );
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [justAuthenticated, setJustAuthenticated] = useState<boolean>(false);

  const clearJustAuthenticated = useCallback(() => {
    setJustAuthenticated(false);
  }, []);

  const logout = useCallback(() => {
    setStoredAuthToken(null);
    setToken(null);
    setUser(null);
    setJustAuthenticated(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  useEffect(() => {
    const savedToken = getStoredAuthToken();
    if (!savedToken) {
      setIsLoadingSession(false);
      return;
    }

    let cancelled = false;
    setIsLoadingSession(true);
    authApi
      .me()
      .then((res) => {
        if (!cancelled) {
          setUser(res.user);
          setToken(savedToken);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStoredAuthToken(null);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingSession(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<void> => {
    setIsAuthenticating(true);
    try {
      const res = await authApi.login(payload);
      setStoredAuthToken(res.token);
      setJustAuthenticated(true);
      setToken(res.token);
      setUser(res.user);
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const register = useCallback(
    async (payload: RegisterPayload): Promise<void> => {
      setIsAuthenticating(true);
      try {
        const res = await authApi.register(payload);
        setStoredAuthToken(res.token);
        setJustAuthenticated(true);
        setToken(res.token);
        setUser(res.user);
      } finally {
        setIsAuthenticating(false);
      }
    },
    []
  );

  const loginWithGoogle = useCallback(
    async (credential: string): Promise<void> => {
      setIsAuthenticating(true);
      try {
        const res = await authApi.google({ credential });
        setStoredAuthToken(res.token);
        setJustAuthenticated(true);
        setToken(res.token);
        setUser(res.user);
      } finally {
        setIsAuthenticating(false);
      }
    },
    []
  );

  const completeTour = useCallback(async (): Promise<void> => {
    setUser((prev) => (prev ? { ...prev, hasSeenTour: true } : prev));
    try {
      const res = await authApi.markTourCompleted();
      setUser(res.user);
    } catch {
      // Ya se actualizó en memoria; si falla red puntual no bloquear la UI
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoadingSession,
      isAuthenticating,
      justAuthenticated,
      clearJustAuthenticated,
      login,
      register,
      loginWithGoogle,
      completeTour,
      logout,
    }),
    [
      user,
      token,
      isLoadingSession,
      isAuthenticating,
      justAuthenticated,
      clearJustAuthenticated,
      login,
      register,
      loginWithGoogle,
      completeTour,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.');
  }
  return ctx;
}
