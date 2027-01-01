import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { useAuth } from '@/features/auth/auth-context'
import AppLayout from '@/layouts/AppLayout'
import DashboardPage from '@/pages/DashboardPage'
import ItemsPage from '@/pages/ItemsPage'
import LoginPage from '@/pages/LoginPage'
import ReportsPage from '@/pages/ReportsPage'
import TransactionsPage from '@/pages/TransactionsPage'
import PlaceholderPage from '@/pages/PlaceholderPage'

function RouteGuard({ guestOnly = false }: { guestOnly?: boolean }) {
  const { user, loading } = useAuth()

  if (loading) return <p className="p-6 text-muted-foreground">Memuat...</p>
  if (guestOnly && user) return <Navigate to="/" replace />
  if (!guestOnly && !user) return <Navigate to="/login" replace />

  return <Outlet />
}

function OwnerOnly() {
  const { user } = useAuth()
  return user?.role === 'owner' ? <Outlet /> : <Navigate to="/" replace />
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
            <Route element={<AppLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/items" element={<ItemsPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route element={<OwnerOnly />}>
                <Route path="/users" element={<PlaceholderPage title="Pengguna" />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
