import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Home,
  LogIn,
  LogOut,
  MessageSquare,
  MoreHorizontal,
  Radio,
  Search,
  Shield,
  Sparkles,
  Target,
  Trophy,
  User,
} from 'lucide-react';
import { BackendBanner } from '../common/BackendBanner.jsx';
import { BottomSheet } from '../common/BottomSheet.jsx';
import { Button } from '../common/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export const DESKTOP_NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/live', label: 'Live Matches' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/chat', label: 'Fan Chat' },
  { to: '/ask', label: 'Ask the Match' },
  { to: '/login', label: 'Login / Signup' },
];

const MOBILE_TABS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/live', label: 'Live', icon: Radio },
  { to: '/predictions', label: 'Predict', icon: Target },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
];

const MORE_ITEMS = [
  { to: '/chat', label: 'Fan Chat', icon: MessageSquare },
  { to: '/ask', label: 'Ask the Match', icon: Sparkles },
];

function CricketBallIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#E5383B" stroke="#FF8A1F" strokeWidth="1.5" />
      <path d="M7 5 C11 10, 11 14, 7 19" stroke="#FFFFFF" strokeWidth="1.4" fill="none" strokeDasharray="2 2" />
      <path d="M17 5 C13 10, 13 14, 17 19" stroke="#FFFFFF" strokeWidth="1.4" fill="none" strokeDasharray="2 2" />
    </svg>
  );
}

function getInitials(name = 'U') {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name).slice(0, 2).toUpperCase();
}

export function AppShell() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const moreBtnRef = useRef(null);
  const avatarBtnRef = useRef(null);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!menuOpen) return undefined;

    function handleClickOutside(e) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target) &&
        !avatarBtnRef.current?.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        avatarBtnRef.current?.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const items = [...(menuRef.current?.querySelectorAll('[role="menuitem"]') || [])];
        if (items.length === 0) return;
        e.preventDefault();
        const idx = items.indexOf(document.activeElement);
        const nextIdx =
          e.key === 'ArrowDown'
            ? (idx + 1) % items.length
            : (idx - 1 + items.length) % items.length;
        items[nextIdx].focus();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  function handleLogout() {
    setMenuOpen(false);
    setMoreOpen(false);
    logout();
    navigate('/');
  }

  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>

      <BackendBanner />

      <header className="site-header">
        <div className="site-header-inner">
          <NavLink to="/" className="wordmark">
            <CricketBallIcon />
            <span>Krikbuzz Live</span>
          </NavLink>

          <nav className="desktop-nav" aria-label="Main navigation">
            {DESKTOP_NAV_ITEMS.filter((item) => !(isAuthenticated && item.to === '/login')).map(
              ({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  {label}
                </NavLink>
              )
            )}
          </nav>

          <div className="header-actions" style={{ position: 'relative' }}>
            <Button variant="icon" aria-label="Search matches" onClick={() => navigate('/live')}>
              <Search size={18} />
            </Button>
            <Button variant="icon" aria-label="Notifications" onClick={() => navigate('/live')}>
              <Bell size={18} />
            </Button>

            {isAuthenticated ? (
              <>
                <button
                  ref={avatarBtnRef}
                  type="button"
                  aria-label="User menu"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((o) => !o)}
                  className="initials-avatar"
                  style={{ width: 38, height: 38, cursor: 'pointer', borderColor: 'var(--accent)' }}
                >
                  {getInitials(user?.name)}
                </button>

                {menuOpen ? (
                  <div
                    ref={menuRef}
                    role="menu"
                    style={{
                      position: 'absolute',
                      top: '48px',
                      right: 0,
                      minWidth: 200,
                      background: 'var(--surface-2)',
                      border: '1px solid var(--line)',
                      borderRadius: '14px',
                      padding: 'var(--space-2)',
                      boxShadow: 'var(--card-shadow)',
                      display: 'grid',
                      gap: 4,
                      zIndex: 60,
                    }}
                  >
                    <div style={{ padding: '6px 10px', borderBottom: '1px solid var(--line)' }}>
                      <div style={{ fontWeight: 700, fontSize: 'var(--text-sm)' }}>
                        {user?.name || 'Fan'}
                      </div>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: isAdmin ? 'var(--gold)' : 'var(--accent)',
                        }}
                      >
                        {isAdmin ? 'Admin' : 'Fan'}
                      </span>
                    </div>

                    {isAdmin ? (
                      <NavLink
                        to="/admin"
                        role="menuitem"
                        className="nav-link"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Shield size={15} /> Admin panel
                      </NavLink>
                    ) : null}

                    <button
                      type="button"
                      role="menuitem"
                      className="nav-link"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                      onClick={handleLogout}
                    >
                      <LogOut size={15} /> Logout
                    </button>
                  </div>
                ) : null}
              </>
            ) : (
              <Button variant="icon" aria-label="Account profile" onClick={() => navigate('/login')}>
                <User size={18} />
              </Button>
            )}
          </div>
        </div>
      </header>

      <main id="main" className="main-container" tabIndex={-1}>
        <Outlet />
      </main>

      <nav className="mobile-tabbar" aria-label="Mobile navigation">
        {MOBILE_TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `tabbar-item${isActive ? ' active' : ''}`}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}

        <button
          ref={moreBtnRef}
          type="button"
          className="tabbar-item"
          aria-label="More navigation options"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
        >
          <MoreHorizontal size={18} />
          <span>More</span>
        </button>
      </nav>

      <BottomSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="More"
        returnFocusRef={moreBtnRef}
      >
        <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
          {MORE_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMoreOpen(false)}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              style={{ border: '1px solid var(--line)', borderRadius: '12px' }}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}

          {isAuthenticated ? (
            <>
              {isAdmin ? (
                <NavLink
                  to="/admin"
                  onClick={() => setMoreOpen(false)}
                  className="nav-link"
                  style={{ border: '1px solid var(--line)', borderRadius: '12px' }}
                >
                  <Shield size={17} />
                  <span>Admin panel</span>
                </NavLink>
              ) : null}
              <button
                type="button"
                className="nav-link"
                onClick={handleLogout}
                style={{
                  border: '1px solid var(--line)',
                  borderRadius: '12px',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                <LogOut size={17} />
                <span>Logout ({user?.name})</span>
              </button>
            </>
          ) : (
            <NavLink
              to="/login"
              onClick={() => setMoreOpen(false)}
              className="nav-link"
              style={{ border: '1px solid var(--line)', borderRadius: '12px' }}
            >
              <LogIn size={17} />
              <span>Login / Signup</span>
            </NavLink>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
