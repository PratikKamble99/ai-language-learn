import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from './store';
import { checkAuth } from './store/slices/authSlice';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import LessonsPage from './pages/LessonsPage';
import EnhancedLessonsPage from './pages/EnhancedLessonsPage';
import LessonPlayerPage from './pages/LessonPlayerPage';
import ConversationPage from './pages/ConversationPage';
import RealTimeConversationPage from './pages/RealTimeConversationPage';
import VoicePage from './pages/VoicePage';
import AnalyticsPage from './pages/AnalyticsPage';
import SubscriptionPage from './pages/SubscriptionPage';

// Components
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import LoadingSpinner from './components/LoadingSpinner';

function App() {
  const dispatch = useDispatch<AppDispatch>();
  const { user, isLoading } = useSelector((state: RootState) => state.auth);
  const [initialAuthCheck, setInitialAuthCheck] = useState(false);

  useEffect(() => {
    dispatch(checkAuth()).finally(() => {
      setInitialAuthCheck(true);
    });
  }, [dispatch]);

  // Show loading spinner during initial auth check
  if (isLoading || !initialAuthCheck) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />

      {/* Protected routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Layout>
            <DashboardPage />
          </Layout>
        </ProtectedRoute>
      } />

      <Route path="/lessons" element={
        <ProtectedRoute>
          <Layout>
            <EnhancedLessonsPage />
          </Layout>
        </ProtectedRoute>
      } />

      <Route path="/lessons-basic" element={
        <ProtectedRoute>
          <Layout>
            <LessonsPage />
          </Layout>
        </ProtectedRoute>
      } />

      <Route path="/lesson/:lessonId" element={
        <ProtectedRoute>
          <Layout>
            <LessonPlayerPage />
          </Layout>
        </ProtectedRoute>
      } />

      <Route path="/conversation" element={
        <ProtectedRoute>
          <Layout>
            <ConversationPage />
          </Layout>
        </ProtectedRoute>
      } />

      <Route path="/realtime-conversation" element={
        <ProtectedRoute>
          <Layout>
            <RealTimeConversationPage />
          </Layout>
        </ProtectedRoute>
      } />

      <Route path="/voice" element={
        <ProtectedRoute>
          <Layout>
            <VoicePage />
          </Layout>
        </ProtectedRoute>
      } />

      <Route path="/analytics" element={
        <ProtectedRoute>
          <Layout>
            <AnalyticsPage />
          </Layout>
        </ProtectedRoute>
      } />

      <Route path="/subscription" element={
        <ProtectedRoute>
          <Layout>
            <SubscriptionPage />
          </Layout>
        </ProtectedRoute>
      } />

      {/* Catch all route - redirect to dashboard for authenticated users, login for others */}
      <Route path="*" element={user ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;