import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { USE_MOCK } from '../config/env.js';
import { login as apiLogin, signup as apiSignup } from '../services/api.js';
import { clearToken, getToken, setToken, subscribe } from '../services/tokenStore.js';

const USER_STORAGE_KEY = 'krikbuzz_user';
const AuthContext = createContext(null);

function sanitizeUser(user) {
  if (!user) return null;
  // Never store password or secret fields in localStorage.
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role || 'fan',
  };
}

function readStoredUser() {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    return raw ? sanitizeUser(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveStoredUser(user) {
  try {
    if (user) window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(sanitizeUser(user)));
    else window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage errors in private windows.
  }
}

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(() => (getToken() ? readStoredUser() : null));
  const [notice, setNotice] = useState('');
  const [status] = useState('ready');

  useEffect(() => {
    return subscribe((nextToken) => {
      setTokenState((prevToken) => {
        // If a stored token was cleared externally (e.g. 401 in apiClient), notify the user.
        if (prevToken && !nextToken) {
          setUser(null);
          saveStoredUser(null);
          setNotice('Your session expired. Please log in again.');
        }
        return nextToken;
      });
    });
  }, []);

  const persistSession = useCallback((res) => {
    const safeUser = sanitizeUser(res.user);
    setNotice('');
    setToken(res.token);
    setTokenState(res.token);
    setUser(safeUser);
    saveStoredUser(safeUser);
    return { token: res.token, user: safeUser };
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const res = await apiLogin({ email, password });
      return persistSession(res);
    },
    [persistSession]
  );

  const signup = useCallback(
    async ({ email, password, name }) => {
      const res = await apiSignup({ email, password, name });
      return persistSession(res);
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    setNotice('');
    setUser(null);
    setTokenState(null);
    saveStoredUser(null);
    clearToken();
  }, []);

  const loginDemoFan = useCallback(async () => {
    if (!USE_MOCK) return null;
    return login({ email: 'fan@krikbuzz.local', password: 'fan12345' });
  }, [login]);

  const loginDemoAdmin = useCallback(async () => {
    if (!USE_MOCK) return null;
    return login({ email: 'admin@krikbuzz.local', password: 'AdminPass123' });
  }, [login]);

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token),
    isAdmin: user?.role === 'admin',
    status,
    notice,
    clearNotice: () => setNotice(''),
    login,
    signup,
    logout,
    loginDemoFan,
    loginDemoAdmin,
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
