import {
  Bell,
  CreditCard,
  Download,
  Heart,
  LogOut,
  Newspaper,
  SlidersHorizontal,
  User,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useLayoutEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api/api'
import { API_BASE_URL } from '../api/config'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { logout } from '../features/authSlice'
import { TabCountsProvider, useTabCounts } from '../features/tabCounts'
import { useNow } from '../lib/hooks'
import { subscriptionDaysLeft } from '../lib/subscription'
import { cn } from './ui/cn'

const APK_DOWNLOAD_URL = `${API_BASE_URL.replace(/\/api$/, '')}/apk/fb-alert.apk`

type NavItem = {
  to: string
  label: string
  icon: LucideIcon
}

const NAV_ITEMS: NavItem[] = [
  { to: '/alerts', label: 'Alertes', icon: Bell },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/favorites', label: 'Favoris', icon: Heart },
  { to: '/monitors', label: 'Surveillances', icon: SlidersHorizontal },
  { to: '/profile', label: 'Profil', icon: User },
]

function scrollToTop() {
  window.scrollTo(0, 0)
}

function initials(email: string): string {
  return email ? email.slice(0, 2).toUpperCase() : '??'
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
        <Bell className="h-4 w-4" />
      </div>
      {compact ? null : (
        <div className="leading-tight">
          <p className="text-base font-extrabold tracking-tight text-ink">
            FB-Alert
          </p>
          <p className="text-[10px] font-semibold tracking-wide text-ink-muted uppercase">
            Veille FB
          </p>
        </div>
      )}
    </div>
  )
}

function AppLayoutContent() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const profile = useAppSelector((state) => state.auth.profile)
  const sessionEmail = useAppSelector((state) => state.auth.email)
  const { alertsCount, newsCount, favoritesCount, monitorsCount, usersCount } =
    useTabCounts()
  const { pathname } = useLocation()
  const now = useNow()
  const email = profile?.email ?? sessionEmail
  const isAdmin = profile?.role === 'ADMIN'
  const profileDaysLeft = profile ? subscriptionDaysLeft(profile, now) : null

  useLayoutEffect(() => {
    scrollToTop()
  }, [pathname])

  const countFor = (to: string): number | null => {
    if (to === '/alerts') return alertsCount > 0 ? alertsCount : null
    if (to === '/news') return newsCount > 0 ? newsCount : null
    if (to === '/favorites') return favoritesCount > 0 ? favoritesCount : null
    if (to === '/monitors') return monitorsCount > 0 ? monitorsCount : null
    if (to === '/profile') return profileDaysLeft
    return null
  }

  const onLogout = () => {
    dispatch(logout())
    dispatch(api.util.resetApiState())
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F7F8FA] text-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white md:flex">
        <div className="px-5 pt-6 pb-5">
          <Logo />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const count = countFor(item.to)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={scrollToTop}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-primary-soft text-primary'
                      : 'text-ink-secondary hover:bg-input hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="min-w-0 flex-1 truncate">
                      {item.label}
                    </span>
                    {count != null ? (
                      <span
                        className={cn(
                          'inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none',
                          isActive
                            ? 'bg-primary text-white'
                            : 'bg-primary-soft text-primary',
                        )}
                      >
                        {count}
                      </span>
                    ) : null}
                  </>
                )}
              </NavLink>
            )
          })}

          <div className="my-3 border-t border-line" />

          <NavLink
            to={isAdmin ? '/admin/subscriptions' : '/subscription'}
            onClick={scrollToTop}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                isActive
                  ? 'bg-primary-soft text-primary'
                  : 'text-ink-secondary hover:bg-input hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isAdmin ? (
                  <Users className="h-[18px] w-[18px] shrink-0" />
                ) : (
                  <CreditCard className="h-[18px] w-[18px] shrink-0" />
                )}
                <span className="min-w-0 flex-1 truncate">
                  {isAdmin ? 'Abonnements' : 'Abonnement'}
                </span>
                {isAdmin && usersCount > 0 ? (
                  <span
                    className={cn(
                      'inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none',
                      isActive
                        ? 'bg-primary text-white'
                        : 'bg-primary-soft text-primary',
                    )}
                  >
                    {usersCount}
                  </span>
                ) : null}
              </>
            )}
          </NavLink>

          <a
            href={APK_DOWNLOAD_URL}
            download="fb-alert.apk"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-input hover:text-ink"
          >
            <Download className="h-[18px] w-[18px] shrink-0" />
            <span className="min-w-0 flex-1 truncate">
              Télécharger Application
            </span>
          </a>
        </nav>

        <div className="border-t border-line p-3">
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
              {initials(email)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{email}</p>
              <p className="text-[11px] text-ink-muted">
                {isAdmin ? 'Administrateur' : 'Utilisateur'}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur md:hidden">
        <Logo compact />
        <a
          href={APK_DOWNLOAD_URL}
          download="fb-alert.apk"
          aria-label="Télécharger l’application"
          title="Télécharger l’application"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span>Application</span>
        </a>
      </header>

      <main className="min-w-0 pt-14 pb-24 md:pt-0 md:pl-64 md:pb-8">
        <div className="w-full px-3 py-5 sm:px-5 md:py-7">
          <Outlet />
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="grid h-16 grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const count = countFor(item.to)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={scrollToTop}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold transition-colors',
                    isActive
                      ? 'text-primary'
                      : 'text-ink-muted hover:text-ink-secondary',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="relative inline-flex">
                      <Icon className="h-[19px] w-[19px]" />
                      {count != null ? (
                        <span
                          className={cn(
                            'absolute -top-1.5 -right-2.5 z-10 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold leading-none',
                            isActive
                              ? 'bg-primary text-white'
                              : 'bg-primary-soft text-primary',
                          )}
                        >
                          {count}
                        </span>
                      ) : null}
                    </span>
                    <span className="max-w-full truncate">
                      {item.label === 'Surveillances' ? 'Veilles' : item.label}
                    </span>
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

export function AppLayout() {
  const apiKey = useAppSelector((state) => state.auth.apiKey)

  return (
    <TabCountsProvider key={apiKey ?? 'guest'}>
      <AppLayoutContent />
    </TabCountsProvider>
  )
}
