import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../src/services/api.js', () => ({
  login: vi.fn(),
  signup: vi.fn(),
  simulate: vi.fn(),
  getHealth: vi.fn(async () => ({ status: 'ok' })),
}));

import { login, signup, simulate } from '../src/services/api.js';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { clearToken, getToken, setToken } from '../src/services/tokenStore.js';
import { AdminRoute } from '../src/components/common/AdminRoute.jsx';
import { LoginPage } from '../src/pages/LoginPage.jsx';
import { SignupPage } from '../src/pages/SignupPage.jsx';
import { AdminPage } from '../src/pages/AdminPage.jsx';

function setInputValue(el, value) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('Auth UI, Context, Guards & Admin', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.clearAllMocks();
    clearToken();
    window.localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('LoginPage handles 401 error and redirects to "from" on success', async () => {
    login.mockRejectedValueOnce({ status: 401, message: 'Bad credentials' });

    await act(async () => {
      root.render(
        <AuthProvider>
          <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: '/predictions' } }]}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/predictions" element={<div>Predictions Destination</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );
    });

    await act(async () => {
      setInputValue(container.querySelector('#login-email'), 'fan@krikbuzz.local');
      setInputValue(container.querySelector('#login-password'), 'password123');
    });

    await act(async () => {
      container.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });
    expect(container.textContent).toContain('Incorrect email or password');

    login.mockResolvedValueOnce({
      token: 'tok-fan',
      user: { id: 'u1', email: 'fan@krikbuzz.local', name: 'Demo Fan', role: 'fan' },
    });
    await act(async () => {
      container.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });
    expect(container.textContent).toContain('Predictions Destination');
    expect(getToken()).toBe('tok-fan');
  });

  it('SignupPage blocks mismatch, has no role selector, and shows 409 under email', async () => {
    await act(async () => {
      root.render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/signup']}>
            <SignupPage />
          </MemoryRouter>
        </AuthProvider>
      );
    });

    expect(container.querySelector('select')).toBeNull();
    expect(container.textContent).not.toMatch(/select role/i);

    await act(async () => {
      setInputValue(container.querySelector('#signup-name'), 'Asha');
      setInputValue(container.querySelector('#signup-email'), 'asha@example.com');
      setInputValue(container.querySelector('#signup-password'), 'password123');
      setInputValue(container.querySelector('#signup-confirm'), 'different123');
    });

    await act(async () => {
      container.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(container.textContent).toContain('Passwords do not match.');
    expect(signup).not.toHaveBeenCalled();

    await act(async () => {
      setInputValue(container.querySelector('#signup-confirm'), 'password123');
    });
    signup.mockRejectedValueOnce({ status: 409, message: 'Duplicate' });
    await act(async () => {
      container.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });
    expect(container.querySelector('#signup-email-error').textContent).toContain(
      'This email is already registered'
    );
  });

  it('AuthContext restores session, logs out, and sets notice when token is cleared (401)', async () => {
    setToken('saved-tok');
    window.localStorage.setItem(
      'krikbuzz_user',
      JSON.stringify({ id: 'u1', email: 'fan@krikbuzz.local', name: 'Demo Fan', role: 'fan' })
    );

    let ctx;
    function Spy() {
      ctx = useAuth();
      return null;
    }

    await act(async () => {
      root.render(
        <AuthProvider>
          <Spy />
        </AuthProvider>
      );
    });

    expect(ctx.isAuthenticated).toBe(true);
    expect(ctx.user.name).toBe('Demo Fan');

    // Simulate external clearToken() triggered by a 401 in apiClient
    await act(async () => {
      clearToken();
    });
    expect(ctx.isAuthenticated).toBe(false);
    expect(ctx.notice).toContain('Your session expired');
  });

  it('AdminRoute redirects anonymous to /login, blocks fan with "Admins only", allows admin', async () => {
    // 1. Anonymous -> /login
    await act(async () => {
      root.render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin']}>
            <Routes>
              <Route path="/login" element={<div>Login Screen</div>} />
              <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );
    });
    expect(container.textContent).toContain('Login Screen');

    // 2. Fan -> Admins only
    setToken('fan-tok');
    window.localStorage.setItem(
      'krikbuzz_user',
      JSON.stringify({ id: 'u1', email: 'fan@krikbuzz.local', name: 'Fan', role: 'fan' })
    );
    await act(async () => {
      root.unmount();
      root = createRoot(container);
      root.render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin']}>
            <Routes>
              <Route path="/login" element={<div>Login Screen</div>} />
              <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );
    });
    expect(container.textContent).toContain('Admins only');

    // 3. Admin sees panel & 403 shows permission message
    setToken('admin-tok');
    window.localStorage.setItem(
      'krikbuzz_user',
      JSON.stringify({ id: 'u2', email: 'admin@krikbuzz.local', name: 'Admin', role: 'admin' })
    );
    simulate.mockRejectedValueOnce({ status: 403, message: 'Forbidden' });
    await act(async () => {
      root.unmount();
      root = createRoot(container);
      root.render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin']}>
            <Routes>
              <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );
    });
    expect(container.textContent).toContain('Match simulator');

    const startBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Start')
    );
    await act(async () => {
      startBtn.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain('Your account does not have permission');
  });
});
