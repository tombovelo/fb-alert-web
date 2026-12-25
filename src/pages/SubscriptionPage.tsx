import {
  AlertTriangle,
  Clock,
  CreditCard,
  Phone,
  Send,
  UserRound,
  Wallet,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import {
  useGetPaymentPhoneQuery,
  useGetProfileQuery,
  useMySubscriptionRequestQuery,
  useSubmitSubscriptionRequestMutation,
} from '../api/api'
import { getErrorMessage } from '../api/client'
import type { SubscriptionRequest } from '../api/types'
import { useAppDispatch } from '../app/hooks'
import { pushToast } from '../features/uiSlice'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState, Skeleton } from '../components/ui/Feedback'
import { TextField } from '../components/ui/TextField'
import {
  formatAr,
  formatDate,
  formatDateShort,
  formatPhone,
} from '../lib/format'
import { useNow } from '../lib/hooks'
import {
  ROLE_LABELS,
  SUBSCRIPTION_BADGES,
  SUBSCRIPTION_LABELS,
} from '../lib/labels'
import {
  formatDaysLeft,
  subscriptionDaysLeft,
  subscriptionEndsAt,
} from '../lib/subscription'

const DAILY_PRICE_AR = 200

function SubscriptionSkeleton() {
  return (
    <div
      className="flex flex-col md:gap-4"
      aria-busy="true"
      aria-label="Chargement de l’abonnement…"
    >
      <section className="border-b border-line bg-white p-4 sm:p-5 md:rounded-2xl md:border">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-6 w-6 shrink-0 rounded-lg" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-6 w-44 sm:w-52" />
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center">
            <Skeleton className="h-4 w-4 rounded-md" />
          </span>
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center">
            <Skeleton className="h-4 w-4 rounded-md" />
          </span>
          <Skeleton className="h-4 w-52" />
        </div>
        <div className="mt-4 rounded-xl border border-line px-3 py-2.5">
          <Skeleton className="h-3 w-full max-w-2xl" />
          <Skeleton className="mt-2 h-3 w-56 max-w-full" />
        </div>
      </section>

      <section className="border-b border-line bg-white p-4 sm:p-5 md:rounded-2xl md:border">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Skeleton className="h-3.5 w-3.5 shrink-0 rounded-md" />
          <Skeleton className="h-3 w-52 max-w-full" />
        </div>
      </section>

      <section className="border-b border-line bg-white p-4 sm:p-5 md:rounded-2xl md:border">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-4 shrink-0 rounded-md" />
          <Skeleton className="h-4 w-44" />
        </div>
        <Skeleton className="mt-3 h-4 w-full max-w-3xl" />
        <Skeleton className="mt-2 h-3 w-64 max-w-full" />
      </section>
    </div>
  )
}

export function SubscriptionPage() {
  const dispatch = useAppDispatch()
  const now = useNow()

  const profileQuery = useGetProfileQuery()
  const phoneQuery = useGetPaymentPhoneQuery()
  const requestQuery = useMySubscriptionRequestQuery()
  const [submitRequest, { isLoading: submitting }] =
    useSubmitSubscriptionRequestMutation()

  const [days, setDays] = useState('')
  const [reference, setReference] = useState('')
  const [senderPhone, setSenderPhone] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [submittedRequest, setSubmittedRequest] =
    useState<SubscriptionRequest | null>(null)

  const profile = profileQuery.data
  const phone = phoneQuery.data?.phone ?? null
  const request = submittedRequest ?? requestQuery.data?.request ?? null
  const anyError =
    profileQuery.error ?? phoneQuery.error ?? requestQuery.error ?? null
  const loading =
    (profileQuery.isLoading && !profileQuery.data) ||
    (phoneQuery.isLoading && !phoneQuery.data) ||
    (requestQuery.isLoading && !requestQuery.data)

  const refetchAll = () => {
    void profileQuery.refetch()
    void phoneQuery.refetch()
    void requestQuery.refetch()
  }

  if (loading) {
    return <SubscriptionSkeleton />
  }

  if (!profile) {
    return (
      <div>
        <EmptyState
          icon={CreditCard}
          title="Chargement impossible"
          subtitle={getErrorMessage(anyError, 'Impossible de charger votre abonnement.')}
          action={
            <Button variant="outline" onClick={refetchAll}>
              Réessayer
            </Button>
          }
        />
      </div>
    )
  }

  const status = profile.subscriptionStatus ?? 'TRIAL'
  const statusLabel = SUBSCRIPTION_LABELS[status] ?? status
  const statusBadge = SUBSCRIPTION_BADGES[status] ?? 'amber'
  const daysLeft = subscriptionDaysLeft(profile, now)
  const endsAt = subscriptionEndsAt(profile)
  const isUnlimitedActive =
    status === 'ACTIVE' && !profile.subscriptionExpiresAt
  const activeNow =
    status === 'ACTIVE' &&
    (!profile.subscriptionExpiresAt ||
      new Date(profile.subscriptionExpiresAt).getTime() > now)

  const requestedDays = Number.parseInt(days.trim(), 10)
  const requestedTotal =
    Number.isFinite(requestedDays) && requestedDays > 0
      ? requestedDays * DAILY_PRICE_AR
      : null

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    const d = Number.parseInt(days.trim(), 10)
    if (!Number.isFinite(d) || d < 1 || d > 365) {
      setFormError('Saisissez un nombre de jours entre 1 et 365.')
      return
    }
    if (!reference.trim()) {
      setFormError('Indiquez la référence du paiement.')
      return
    }
    if (senderPhone.trim().length < 5) {
      setFormError('Indiquez le numéro depuis lequel l’argent a été envoyé.')
      return
    }
    try {
      const created = await submitRequest({
        days: d,
        paymentReference: reference.trim(),
        senderPhone: senderPhone.trim(),
      }).unwrap()
      setSubmittedRequest(created)
      setDays('')
      setReference('')
      setSenderPhone('')
      dispatch(
        pushToast({
          type: 'success',
          message: 'Demande envoyée. Elle sera traitée par l’administrateur.',
        }),
      )
    } catch (err) {
      setFormError(getErrorMessage(err, 'Envoi impossible.'))
    }
  }

  return (
    <div>
      {anyError ? (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
          <span>
            {getErrorMessage(anyError, 'Certaines informations n’ont pas pu être chargées.')}
          </span>
          <button
            type="button"
            onClick={refetchAll}
            className="shrink-0 font-bold underline"
          >
            Réessayer
          </button>
        </div>
      ) : null}

      <div className="flex flex-col md:gap-4">
        <section className="border-b border-line bg-white p-4 sm:p-5 md:rounded-2xl md:border">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Phone className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-ink">Numéro :</span>
            <span className="text-lg font-extrabold break-all text-primary sm:text-xl">
              {phone ? formatPhone(phone) : 'Aucun numéro configuré'}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2 text-sm text-ink-secondary">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center text-primary">
              <UserRound className="h-4 w-4" />
            </span>
            <span>Nom : Agnontsoa Hourray</span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center text-primary">
              <Wallet className="h-4 w-4" />
            </span>
            <span className="font-semibold text-ink">Montant :</span>
            <span className="font-bold text-ink">
              {formatAr(DAILY_PRICE_AR * 2)} Ar pour 2 jours
            </span>
          </div>

          <div className="mt-4 rounded-xl bg-input px-3 py-2.5 text-xs leading-relaxed text-ink-secondary">
            Envoyez le montant sur ce numéro puis remplissez le formulaire
            ci-dessous avec la référence du paiement.
            <span className="mt-1 block font-semibold text-ink-secondary">
              Tarif : {formatAr(DAILY_PRICE_AR)} Ar par jour, de 1 à 365 jours.
            </span>
          </div>
        </section>

        <section className="border-b border-line bg-white p-4 sm:p-5 md:rounded-2xl md:border">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-ink">Mon abonnement</h2>
            <Badge tone={statusBadge}>{statusLabel}</Badge>
          </div>
          {status === 'TRIAL' && endsAt && daysLeft != null ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-secondary">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              Essai jusqu’au {formatDateShort(endsAt.toISOString())} ·{' '}
              {formatDaysLeft(daysLeft)}
            </p>
          ) : null}
          {status === 'ACTIVE' && isUnlimitedActive ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-secondary">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              Abonnement actif sans date d’expiration.
            </p>
          ) : null}
          {status === 'ACTIVE' && !isUnlimitedActive && endsAt && daysLeft != null ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-secondary">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              Fin : {formatDateShort(endsAt.toISOString())} ·{' '}
              {formatDaysLeft(daysLeft)}
            </p>
          ) : null}
        </section>

        {request ? (
          <section className="border-b border-amber-soft bg-amber-soft/50 p-4 sm:p-5 md:rounded-2xl md:border">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber" />
              <h2 className="text-sm font-bold text-ink">Demande en attente</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              {request.days} jour{request.days > 1 ? 's' : ''} ·{' '}
              {formatAr(request.days * DAILY_PRICE_AR)} Ar · Réf :{' '}
              <span className="font-semibold break-all text-ink">
                {request.paymentReference}
              </span>{' '}
              · Envoyé depuis {formatPhone(request.senderPhone)} · le{' '}
              {formatDate(request.createdAt)}
            </p>
            <p className="mt-2 text-xs text-ink-secondary">
              En attente de validation par l’administrateur.
            </p>
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-danger-soft px-3 py-2.5 text-xs font-bold text-danger">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                N’envoyez aucun montant supplémentaire : votre demande est déjà
                en cours de traitement.
              </span>
            </div>
          </section>
        ) : activeNow ? (
          <section className="border-b border-danger/30 bg-danger-soft p-4 sm:p-5 md:rounded-2xl md:border">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-danger" />
              <h2 className="text-sm font-extrabold text-danger">
                Abonnement actif
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-danger">
              Vous avez déjà un abonnement actif. Une nouvelle demande sera
              possible à la fin de celui-ci.
            </p>
            <p className="mt-2 text-xs font-bold text-danger">
              N’envoyez aucun argent : votre demande ne serait pas traitée.
            </p>
          </section>
        ) : (
          <section className="border-b border-line bg-white p-4 sm:p-5 md:rounded-2xl md:border">
            <h2 className="text-sm font-bold text-ink">Nouvelle demande</h2>
            <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-3">
              {formError ? (
                <div className="rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
                  {formError}
                </div>
              ) : null}
              <TextField
                label="Nombre de jours"
                type="number"
                min={1}
                max={365}
                inputMode="numeric"
                placeholder="Entre 1 et 365"
                value={days}
                onChange={(event) => {
                  setDays(event.target.value)
                  setFormError(null)
                }}
                disabled={submitting}
                hint={
                  requestedTotal != null
                    ? `Montant à envoyer : ${formatAr(requestedTotal)} Ar (${requestedDays} jour${requestedDays > 1 ? 's' : ''})`
                    : 'Tarif : 200 Ar par jour, de 1 à 365 jours.'
                }
              />
              <TextField
                label="Référence du paiement"
                placeholder="Référence de la transaction"
                value={reference}
                onChange={(event) => {
                  setReference(event.target.value)
                  setFormError(null)
                }}
                autoComplete="off"
                disabled={submitting}
              />
              <TextField
                label="Numéro envoyant l’argent"
                type="tel"
                placeholder="Ex : 034 12 345 67"
                value={senderPhone}
                onChange={(event) => {
                  setSenderPhone(event.target.value)
                  setFormError(null)
                }}
                autoComplete="tel"
                disabled={submitting}
              />
              <Button
                type="submit"
                fullWidth
                loading={submitting}
                icon={<Send className="h-4 w-4" />}
                className="mt-1"
              >
                Envoyer la demande
              </Button>
            </form>
          </section>
        )}

        {profile.role === 'ADMIN' ? (
          <p className="mt-3 text-xs text-ink-muted md:mt-0">
            Connecté en tant qu’{ROLE_LABELS[profile.role] ?? profile.role} :
            votre abonnement est géré par l’administration.
          </p>
        ) : null}
      </div>
    </div>
  )
}
