import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { USE_MOCK } from '../config/env.js';
import { login as apiLogin } from '../services/api.js';
import { clearToken, getToken, setToken, subscribe } from '../services/tokenStore.js';

const USER_STORAGE_KEY = 'krikbuzz_user';
const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveStoredUser(user) {
  try {
    if (user) window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    else window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage errors in private windows.
  }
}

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(() => (getToken() ? readStoredUser() : null));

  useEffect(() => {
    return subscribe((nextToken) => {
      setTokenState(nextToken);
      if (!nextToken) {
        setUser(null);
        saveStoredUser(null);
      }
    });
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const res = await apiLogin({ email, password });
    setToken(res.token);
    setUser(res.user);
    saveStoredUser(res.user);
    return res;
  }, []);

  const loginDemoFan = useCallback(async () => {
    if (!USE_MOCK) return null;
    return login({ email: 'fan@krikbuzz.local', password: 'fan12345' });
  }, [login]);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    saveStoredUser(null);
  }, []);

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token),
    login,
    loginDemoFan,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
