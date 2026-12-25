import type { Profile } from '../api/types'

export const TRIAL_DAYS = 2
const DAY_MS = 86_400_000

type SubscriptionProfile = Pick<
  Profile,
  'subscriptionStatus' | 'subscriptionExpiresAt' | 'createdAt'
>

export function trialEndsAt(createdAt: string): Date {
  return new Date(new Date(createdAt).getTime() + TRIAL_DAYS * DAY_MS)
}

export function subscriptionEndsAt(profile: SubscriptionProfile): Date | null {
  if (profile.subscriptionStatus === 'TRIAL') {
    return trialEndsAt(profile.createdAt)
  }
  if (profile.subscriptionStatus === 'ACTIVE' && profile.subscriptionExpiresAt) {
    return new Date(profile.subscriptionExpiresAt)
  }
  return null
}

export function subscriptionDaysLeft(
  profile: SubscriptionProfile,
  now = Date.now(),
): number | null {
  if (
    profile.subscriptionStatus !== 'TRIAL' &&
    profile.subscriptionStatus !== 'ACTIVE'
  ) {
    return null
  }
  const end = subscriptionEndsAt(profile)
  if (!end || Number.isNaN(end.getTime())) return null
  const days = Math.max(0, Math.ceil((end.getTime() - now) / DAY_MS))
  if (profile.subscriptionStatus === 'TRIAL') {
    return Math.min(days, TRIAL_DAYS)
  }
  return days
}

export function formatDaysLeft(days: number | null): string {
  if (days == null) return 'Illimité'
  return `${days} jour${days > 1 ? 's' : ''} restant${days > 1 ? 's' : ''}`
}
