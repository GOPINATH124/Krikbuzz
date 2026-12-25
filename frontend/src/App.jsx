import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { AdminRoute } from './components/common/AdminRoute.jsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { Card } from './components/common/Card.jsx';
import { Skeleton } from './components/common/Skeleton.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { RouteFocusManager } from './hooks/usePageMeta.js';
import { HomePage } from './pages/HomePage.jsx';
import { LiveMatchesPage } from './pages/LiveMatchesPage.jsx';
import { LeaderboardPage } from './pages/LeaderboardPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';
import { StyleguidePage } from './pages/StyleguidePage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

// Lazy-load heavier routes to keep initial bundle size small.
const MatchCentrePage = lazy(() =>
  import('./pages/MatchCentrePage.jsx').then((m) => ({ default: m.MatchCentrePage }))
);
const PredictionsPage = lazy(() =>
  import('./pages/PredictionsPage.jsx').then((m) => ({ default: m.PredictionsPage }))
);
const ChatPage = lazy(() =>
  import('./pages/ChatPage.jsx').then((m) => ({ default: m.ChatPage }))
);
const AskPage = lazy(() =>
  import('./pages/AskPage.jsx').then((m) => ({ default: m.AskPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage.jsx').then((m) => ({ default: m.AdminPage }))
);

function RouteFallback() {
  return (
    <Card style={{ display: 'grid', gap: 'var(--space-3)' }}>
      <Skeleton height={28} width="45%" />
      <Skeleton height={120} />
    </Card>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <RouteFocusManager />
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route element={<AppShell />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/live" element={<LiveMatchesPage />} />
                <Route path="/match/:id" element={<MatchCentrePage />} />
                <Route path="/predictions" element={<PredictionsPage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/ask" element={<AskPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminPage />
                    </AdminRoute>
                  }
                />
                {import.meta.env.DEV ? <Route path="/styleguide" element={<StyleguidePage />} /> : null}
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
