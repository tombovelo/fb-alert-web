import { CalendarDays, CreditCard, LogOut, Mail, Shield, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, useGetProfileQuery } from '../api/api'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { logout, setProfile } from '../features/authSlice'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Skeleton } from '../components/ui/Feedback'
import { useNow } from '../lib/hooks'
import {
  ROLE_LABELS,
  SUBSCRIPTION_BADGES,
  SUBSCRIPTION_LABELS,
} from '../lib/labels'
import { subscriptionDaysLeft } from '../lib/subscription'
import { formatDateShort } from '../lib/format'

function ProfileSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement du profil…">
      <section className="mb-4 flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-4 py-7 text-center">
        <Skeleton className="h-20 w-20 rounded-full" />
        <div className="flex flex-col items-center gap-2">
          <Skeleton className="h-5 w-48 max-w-full" />
          <Skeleton className="h-3 w-24" />
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="divide-y divide-line">
          {Array.from({ length: 7 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5"
            >
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 shrink-0 rounded-md" />
                <Skeleton className="h-4 w-28" />
              </div>
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </section>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-11 flex-1" />
        <Skeleton className="h-11 flex-1" />
      </div>
    </div>
  )
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon?: React.ReactNode
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
      <dt className="flex items-center gap-2 text-sm text-ink-secondary">
        {icon}
        {label}
      </dt>
      <dd className="min-w-0 text-right text-sm font-semibold text-ink">
        {children}
      </dd>
    </div>
  )
}

export function ProfilePage() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const now = useNow()
  const storedProfile = useAppSelector((state) => state.auth.profile)
  const { data, isLoading } = useGetProfileQuery()
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    if (data) dispatch(setProfile(data))
  }, [data, dispatch])

  if (!data && isLoading) {
    return <ProfileSkeleton />
  }

  const profile = data ?? storedProfile

  if (!profile) {
    return <ProfileSkeleton />
  }

  const email = profile.email
  const initials = email ? email.slice(0, 2).toUpperCase() : '??'
  const status = profile.subscriptionStatus ?? 'TRIAL'
  const label = SUBSCRIPTION_LABELS[status] ?? status
  const badgeTone = SUBSCRIPTION_BADGES[status] ?? 'amber'
  const daysLeft = subscriptionDaysLeft(profile, now)
  const isUnlimited = status === 'ACTIVE' && !profile.subscriptionExpiresAt
  const daysValue = isUnlimited
    ? '∞'
    : daysLeft != null
      ? String(daysLeft)
      : null
  const isAdmin = profile.role === 'ADMIN'

  const onLogout = () => {
    setLoggingOut(true)
    dispatch(logout())
    dispatch(api.util.resetApiState())
    navigate('/login', { replace: true })
  }

  return (
    <div>
      <section className="mb-4 flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-4 py-7 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-2xl font-extrabold text-white shadow-sm">
          {initials}
        </div>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold text-ink">{email}</p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {ROLE_LABELS[profile.role] ?? profile.role ?? 'Utilisateur'}
          </p>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-line bg-white">
        <dl className="divide-y divide-line">
          <InfoRow icon={<Mail className="h-4 w-4" />} label="Adresse e-mail">
            <span className="break-all">{email}</span>
          </InfoRow>
          <InfoRow icon={<Shield className="h-4 w-4" />} label="Rôle">
            {ROLE_LABELS[profile.role] ?? profile.role ?? 'Utilisateur'}
          </InfoRow>
          <InfoRow icon={<CreditCard className="h-4 w-4" />} label="Abonnement">
            <Badge tone={badgeTone}>{label}</Badge>
          </InfoRow>
          {daysValue != null ? (
            <InfoRow icon={<CalendarDays className="h-4 w-4" />} label="Jours restants">
              <span className="inline-flex items-center rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-white">
                {isUnlimited ? '∞ Illimité' : `${daysValue} jour${daysValue === '1' ? '' : 's'}`}
              </span>
            </InfoRow>
          ) : null}
          <InfoRow icon={<Users className="h-4 w-4" />} label="Surveillances">
            {profile._count.monitors}
          </InfoRow>
          <InfoRow icon={<Users className="h-4 w-4" />} label="Notifications">
            {profile._count.notifications}
          </InfoRow>
          {profile.createdAt ? (
            <InfoRow
              icon={<CalendarDays className="h-4 w-4" />}
              label="Membre depuis"
            >
              {formatDateShort(profile.createdAt)}
            </InfoRow>
          ) : null}
        </dl>
      </section>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button
          variant="soft"
          className="w-full sm:flex-1"
          icon={<CreditCard className="h-4 w-4" />}
          onClick={() =>
            navigate(isAdmin ? '/admin/subscriptions' : '/subscription')
          }
        >
          {isAdmin ? 'Gérer les abonnements' : 'Voir mon abonnement'}
        </Button>
        <Button
          variant="dangerOutline"
          className="w-full sm:flex-1"
          icon={<LogOut className="h-4 w-4" />}
          onClick={() => setConfirmLogout(true)}
        >
          Se déconnecter
        </Button>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="Se déconnecter ?"
        description="Vous pourrez vous reconnecter à tout moment."
        confirmLabel="Se déconnecter"
        loading={loggingOut}
        onCancel={() => {
          if (!loggingOut) setConfirmLogout(false)
        }}
        onConfirm={onLogout}
      />
    </div>
  )
}
