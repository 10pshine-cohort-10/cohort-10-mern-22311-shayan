import { Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import QuickSearchArea from './components/QuickSearchArea';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import LandingPage from './pages/LandingPage';
import NotePage from './pages/NotePage';
import NotFoundPage from './pages/NotFoundPage';
import ProfilePage from './pages/ProfilePage';
import TrashPage from './pages/TrashPage';

export default function App() {
  // Changes with every navigation, so each note opens in a fresh editor
  const { key } = useLocation();

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      <Route path="/register" element={<AuthPage key="register" mode="register" />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<QuickSearchArea />}>
          <Route element={<Layout />}>
            <Route path="/notes" element={<DashboardPage />} />
            <Route path="/trash" element={<TrashPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
          {/* The editor uses the whole screen, without the side menu */}
          <Route path="/notes/new" element={<NotePage key={key} />} />
          <Route path="/notes/:id" element={<NotePage key={key} />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
