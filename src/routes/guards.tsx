import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '../app/hooks'
import { PageLoader } from '../components/ui/Spinner'

export function RequireAuth() {
  const status = useAppSelector((state) => state.auth.status)
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <PageLoader label="Vérification de la session…" />
      </div>
    )
  }

  if (status !== 'authed') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <Outlet />
}

export function RequireAdmin() {
  const profile = useAppSelector((state) => state.auth.profile)

  if (profile?.role !== 'ADMIN') {
    return <Navigate to="/alerts" replace />
  }

  return <Outlet />
}

export function AuthPageLayout() {
  const status = useAppSelector((state) => state.auth.status)
  const location = useLocation()
  const from =
    (location.state as { from?: string } | null)?.from ?? '/alerts'

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <PageLoader label="Vérification de la session…" />
      </div>
    )
  }

  if (status === 'authed') {
    return <Navigate to={from} replace />
  }

  return <Outlet />
}
