import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/Login';
import { DashboardPage } from './pages/Dashboard';
import { VoiceConversationPage } from './pages/VoiceConversation';
import { HistoryPage } from './pages/History';
import { ConversationDetailPage } from './pages/ConversationDetail';

function AuthRedirect() {
  const { session, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen bg-ink-950" />;
  }

  return <Navigate to={session ? '/dashboard' : '/login'} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AuthRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/voice/:conversationId?"
            element={
              <ProtectedRoute>
                <VoiceConversationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <HistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history/:conversationId"
            element={
              <ProtectedRoute>
                <ConversationDetailPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<AuthRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}