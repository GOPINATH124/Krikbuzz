import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_TITLES = {
  '/': 'Home | Krikbuzz Live',
  '/live': 'Live Matches | Krikbuzz Live',
  '/predictions': 'Predictions | Krikbuzz Live',
  '/leaderboard': 'Leaderboard | Krikbuzz Live',
  '/chat': 'Fan Chat | Krikbuzz Live',
  '/ask': 'Ask the Match | Krikbuzz Live',
  '/login': 'Login | Krikbuzz Live',
  '/signup': 'Sign Up | Krikbuzz Live',
  '/admin': 'Admin Panel | Krikbuzz Live',
  '/styleguide': 'Styleguide | Krikbuzz Live',
};

export function getTitleForPath(pathname = '/') {
  if (pathname.startsWith('/match/')) return 'Match Centre | Krikbuzz Live';
  return ROUTE_TITLES[pathname] || 'Krikbuzz Live';
}

/**
 * Updates document.title and moves keyboard focus to #main / first <h1>
 * on every route change so screen reader users hear the new page.
 */
export function RouteFocusManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = getTitleForPath(pathname);

    const heading = document.querySelector('#main h1');
    const main = document.getElementById('main');
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    } else if (main) {
      main.focus({ preventScroll: true });
    }
  }, [pathname]);

  return null;
}
