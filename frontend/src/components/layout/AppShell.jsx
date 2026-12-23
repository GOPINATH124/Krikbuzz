import { useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Home,
  MessageSquare,
  MoreHorizontal,
  Radio,
  Search,
  Sparkles,
  Target,
  Trophy,
  User,
  LogIn,
} from 'lucide-react';
import { BackendBanner } from '../common/BackendBanner.jsx';
import { BottomSheet } from '../common/BottomSheet.jsx';
import { Button } from '../common/Button.jsx';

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
  { to: '/login', label: 'Login / Signup', icon: LogIn },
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

export function AppShell() {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreBtnRef = useRef(null);
  const navigate = useNavigate();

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
            {DESKTOP_NAV_ITEMS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <Button variant="icon" aria-label="Search matches" onClick={() => navigate('/live')}>
              <Search size={18} />
            </Button>
            <Button variant="icon" aria-label="Notifications" onClick={() => navigate('/live')}>
              <Bell size={18} />
            </Button>
            <Button variant="icon" aria-label="Account profile" onClick={() => navigate('/login')}>
              <User size={18} />
            </Button>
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
        </div>
      </BottomSheet>
    </div>
  );
}
