import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { AdminDashboardPage } from '@/features/admin/AdminDashboardPage';
import { AdminMothersPage } from '@/features/admin/AdminMothersPage';
import { AdminSessionsPage } from '@/features/admin/AdminSessionsPage';
import { AwwManagementPage } from '@/features/admin/AwwManagementPage';
import { AwwPerformancePage } from '@/features/admin/AwwPerformancePage';
import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';
import { UnauthorizedPage } from '@/features/auth/UnauthorizedPage';
import { CounsellingWorkflowPage } from '@/features/counselling/CounsellingWorkflowPage';
import { AwwDashboardPage } from '@/features/dashboard/AwwDashboardPage';
import { FollowupsPage } from '@/features/followups/FollowupsPage';
import { MotherProfilePage } from '@/features/mothers/MotherProfilePage';
import { MothersListPage } from '@/features/mothers/MothersListPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RootRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/aww/dashboard'} replace />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              {/* AWW Routes */}
              <Route element={<ProtectedRoute allowedRole="aww" />}>
                <Route path="/aww/dashboard" element={<AwwDashboardPage />} />
                <Route path="/aww/mothers" element={<MothersListPage />} />
                <Route path="/aww/mothers/:id" element={<MotherProfilePage />} />
                <Route path="/aww/counselling" element={<CounsellingWorkflowPage />} />
                <Route path="/aww/followups" element={<FollowupsPage />} />
              </Route>

              {/* Admin Routes */}
              <Route element={<ProtectedRoute allowedRole="admin" />}>
                <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                <Route path="/admin/mothers" element={<AdminMothersPage />} />
                <Route path="/admin/high-risk-mothers" element={<AdminMothersPage />} />
                <Route path="/admin/sessions" element={<AdminSessionsPage />} />
                <Route path="/admin/awws" element={<AwwManagementPage />} />
                <Route path="/admin/aww-performance" element={<AwwPerformancePage />} />
              </Route>

              {/* Shared Authenticated Routes */}
              <Route element={<ProtectedRoute />}>
                <Route path="/profile" element={<ProfilePage />} />
              </Route>

              <Route path="*" element={<RootRedirect />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
