import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsLoggedIn } from './store/authSlice';

import DashboardLayout     from './layouts/DashboardLayout';
import ProtectedRoute      from './components/common/ProtectedRoute';

import LoginPage           from './pages/LoginPage';
import RegisterPage        from './pages/RegisterPage';
import DashboardPage       from './pages/DashboardPage';
import StartupsPage        from './pages/StartupsPage';
import StartupDetailPage   from './pages/StartupDetailPage';
import InvestmentsPage     from './pages/InvestmentsPage';
import TeamPage            from './pages/TeamPage';
import MessagesPage        from './pages/MessagesPage';
import NotificationsPage   from './pages/NotificationsPage';
import ProfilePage         from './pages/ProfilePage';

function RedirectIfLoggedIn({ children }) {
  const isLoggedIn = useSelector(selectIsLoggedIn);
  return isLoggedIn ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login"    element={<RedirectIfLoggedIn><LoginPage /></RedirectIfLoggedIn>} />
        <Route path="/register" element={<RedirectIfLoggedIn><RegisterPage /></RedirectIfLoggedIn>} />

        {/* Protected dashboard routes (nested) */}
        <Route path="/" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index               element={<DashboardPage />} />
          <Route path="startups"     element={<StartupsPage />} />
          <Route path="startups/:id" element={<StartupDetailPage />} />
          <Route path="investments"  element={<InvestmentsPage />} />
          <Route path="team"         element={<TeamPage />} />
          <Route path="messages"     element={<MessagesPage />} />
          <Route path="notifications"element={<NotificationsPage />} />
          <Route path="profile"      element={<ProfilePage />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
