import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { useAuth } from '@/features/auth/auth-context'
import DashboardPage from '@/pages/DashboardPage'
import LoginPage from '@/pages/LoginPage'

function RouteGuard({ guestOnly = false }: { guestOnly?: boolean }) {
  const { user, loading } = useAuth()

  if (loading) return <p className="p-6 text-muted-foreground">Memuat...</p>
  if (guestOnly && user) return <Navigate to="/" replace />
  if (!guestOnly && !user) return <Navigate to="/login" replace />

  return <Outlet />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<RouteGuard guestOnly />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>
          <Route element={<RouteGuard />}>
            <Route path="/" element={<DashboardPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
