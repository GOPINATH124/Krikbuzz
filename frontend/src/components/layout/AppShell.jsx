import { NavLink, Outlet } from 'react-router-dom';
import { BackendBanner } from '../common/BackendBanner.jsx';
import {
  Home,
  Radio,
  Target,
  Trophy,
  MessageSquare,
  Sparkles,
  LogIn,
  Shield,
} from 'lucide-react';

const DESKTOP_NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/live', label: 'Live', icon: Radio },
  { to: '/predictions', label: 'Predictions', icon: Target },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/chat', label: 'Chat', icon: MessageSquare },
  { to: '/ask', label: 'Ask AI', icon: Sparkles },
  { to: '/login', label: 'Login', icon: LogIn },
  { to: '/admin', label: 'Admin', icon: Shield },
];

const MOBILE_TABS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/live', label: 'Live', icon: Radio },
  { to: '/predictions', label: 'Predict', icon: Target },
  { to: '/leaderboard', label: 'Ranks', icon: Trophy },
  { to: '/chat', label: 'Chat', icon: MessageSquare },
];

export function AppShell() {
  return (
    <div className="app-shell">
      <BackendBanner />

      <header className="top-nav">
        <div className="top-nav-inner">
          <NavLink to="/" className="brand-mark">
            <span className="brand-dot" aria-hidden="true" />
            <span>KRIKBUZZ LIVE</span>
          </NavLink>

          <nav className="desktop-links" aria-label="Primary navigation">
            {DESKTOP_NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <Icon size={15} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {MOBILE_TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `bottom-link${isActive ? ' active' : ''}`}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
