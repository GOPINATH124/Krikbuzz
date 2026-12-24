import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { AdminRoute } from './components/common/AdminRoute.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { LiveMatchesPage } from './pages/LiveMatchesPage.jsx';
import { MatchCentrePage } from './pages/MatchCentrePage.jsx';
import { PredictionsPage } from './pages/PredictionsPage.jsx';
import { LeaderboardPage } from './pages/LeaderboardPage.jsx';
import { ChatPage } from './pages/ChatPage.jsx';
import { AskPage } from './pages/AskPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';
import { AdminPage } from './pages/AdminPage.jsx';
import { StyleguidePage } from './pages/StyleguidePage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
