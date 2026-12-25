import type { SourceStatus, SourceType } from '../api/types'

export const SOURCE_LABELS: Record<SourceType, string> = {
  FEED: 'Fil',
  MARKETPLACE: 'Marketplace',
  GROUP: 'Groupe',
  PAGE: 'Page',
}

export const STATUS_LABELS: Record<SourceStatus, string> = {
  ACTIVE: 'Actif',
  PAUSED: 'En pause',
  ERROR: 'Erreur',
}

export const ROLE_LABELS: Record<string, string> = {
  USER: 'Utilisateur',
  ADMIN: 'Administrateur',
}

export const SUBSCRIPTION_LABELS: Record<string, string> = {
  TRIAL: 'Essai',
  ACTIVE: 'Actif',
  EXPIRED: 'Expiré',
  CANCELLED: 'Annulé',
}

export const SUBSCRIPTION_BADGES: Record<string, 'amber' | 'green' | 'red'> = {
  TRIAL: 'amber',
  ACTIVE: 'green',
  EXPIRED: 'red',
  CANCELLED: 'red',
}
