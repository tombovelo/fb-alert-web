import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { Toaster } from './components/ui/Toaster'
import { AdminSubscriptionsPage } from './pages/AdminSubscriptionsPage'
import { AdminUserMonitorsPage } from './pages/AdminUserMonitorsPage'
import { AlertDetailPage } from './pages/AlertDetailPage'
import { AlertsPage } from './pages/AlertsPage'
import { FavoritesPage } from './pages/FavoritesPage'
import { LoginPage } from './pages/LoginPage'
import { MonitorEditPage } from './pages/MonitorEditPage'
import { MonitorsPage } from './pages/MonitorsPage'
import { NewsPage } from './pages/NewsPage'
import { ProfilePage } from './pages/ProfilePage'
import { RegisterPage } from './pages/RegisterPage'
import { SubscriptionPage } from './pages/SubscriptionPage'
import { AuthBootstrap } from './routes/AuthBootstrap'
import {
  AuthPageLayout,
  RequireAdmin,
  RequireAuth,
} from './routes/guards'

function App() {
  return (
    <>
      <AuthBootstrap />
      <Toaster />
      <Routes>
        <Route path="/" element={<Navigate to="/alerts" replace />} />

        <Route element={<AuthPageLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/alerts/:id" element={<AlertDetailPage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/monitors" element={<MonitorsPage />} />
            <Route path="/monitors/new" element={<MonitorEditPage />} />
            <Route path="/monitors/:id/edit" element={<MonitorEditPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/subscription" element={<SubscriptionPage />} />

            <Route element={<RequireAdmin />}>
              <Route
                path="/admin/subscriptions"
                element={<AdminSubscriptionsPage />}
              />
              <Route
                path="/admin/users/:userId/monitors"
                element={<AdminUserMonitorsPage />}
              />
              <Route
                path="/admin/users/:userId/monitors/new"
                element={<MonitorEditPage />}
              />
              <Route
                path="/admin/users/:userId/monitors/:id/edit"
                element={<MonitorEditPage />}
              />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/alerts" replace />} />
      </Routes>
    </>
  )
}

export default App
