import { Switch, Route, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/shared/ProtectedRoute';
import Login from './pages/Login';
import Unauthorized from './pages/Unauthorized';
import AdminDashboard from './pages/AdminDashboard';
import DoctorPage from './pages/DoctorPage';
import DoctorBranchesPage from './pages/DoctorBranchesPage';
import SecretaryPage from './pages/SecretaryPage';
import SecretaryFinancePage from './pages/SecretaryFinancePage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/unauthorized" component={Unauthorized} />

      <Route path="/admin">
        {() => (
          <ProtectedRoute allowedRoles={['superadmin']}>
            <AdminDashboard />
          </ProtectedRoute>
        )}
      </Route>

      <Route path="/doctor">
        {() => (
          <ProtectedRoute allowedRoles={['doctor']}>
            <DoctorPage />
          </ProtectedRoute>
        )}
      </Route>

      <Route path="/doctor/branches">
        {() => (
          <ProtectedRoute allowedRoles={['doctor']}>
            <DoctorBranchesPage />
          </ProtectedRoute>
        )}
      </Route>

      <Route path="/secretary/finance">
        {() => (
          <ProtectedRoute allowedRoles={['doctor', 'secretary']}>
            <SecretaryFinancePage />
          </ProtectedRoute>
        )}
      </Route>

      <Route path="/secretary">
        {() => (
          <ProtectedRoute allowedRoles={['doctor', 'secretary']}>
            <SecretaryPage />
          </ProtectedRoute>
        )}
      </Route>

      <Route path="/" component={Login} />
      <Route>
        {() => (
          <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900" dir="rtl">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-slate-800 dark:text-white">404 — الصفحة غير موجودة</h1>
              <a href="/" className="mt-4 inline-block text-blue-600 hover:underline">العودة للرئيسية</a>
            </div>
          </div>
        )}
      </Route>
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
