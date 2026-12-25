import {
  Check,
  CircleAlert,
  Clock,
  Phone,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  useAdminDeleteUserMutation,
  useAdminGetPaymentPhoneQuery,
  useAdminRejectSubscriptionRequestMutation,
  useAdminSetPaymentPhoneMutation,
  useAdminSubscriptionsQuery,
  useAdminUpdateRoleMutation,
  useAdminUpdateSubscriptionMutation,
} from '../api/api'
import { getErrorMessage } from '../api/client'
import type { AdminSubscription } from '../api/types'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { pushToast } from '../features/uiSlice'
import { useTabCounts } from '../features/tabCounts'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState, Skeleton } from '../components/ui/Feedback'
import { MarqueeText } from '../components/ui/MarqueeText'
import { Switch } from '../components/ui/Switch'
import { TextField } from '../components/ui/TextField'
import {
  formatDate,
  formatDateShort,
  formatPhone,
} from '../lib/format'
import { useNow } from '../lib/hooks'
import {
  SUBSCRIPTION_BADGES,
  SUBSCRIPTION_LABELS,
} from '../lib/labels'

const DAY_MS = 24 * 3600 * 1000
const DAYS_DISPLAY_GRACE_MS = 60_000

function daysLeft(iso: string | null, now: number): number | null {
  if (!iso) return null
  const ms = new Date(iso).getTime() - now
  if (ms <= DAY_MS) return Math.max(0, Math.ceil(ms / DAY_MS))
  return Math.ceil((ms - DAYS_DISPLAY_GRACE_MS) / DAY_MS - 1e-9)
}

type BusyAction = 'activate' | 'resiliate' | 'role' | 'delete'

function SubscriptionsSkeleton() {
  return (
    <div className="flex flex-col md:gap-4">
      <div className="border-b border-line bg-white p-4 sm:p-5 md:rounded-2xl md:border">
        <div className="flex items-start gap-3">
          <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <Skeleton className="h-11 flex-1 rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl sm:w-32" />
        </div>
      </div>

      <div className="flex flex-col md:grid md:grid-cols-1 md:gap-4 xl:grid-cols-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col gap-3 border-b border-line bg-white p-4 md:rounded-2xl md:border"
          >
            <div className="flex items-start justify-between gap-2">
              <Skeleton className="h-4 w-44" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-3 w-10" />
                <Skeleton className="h-6 w-11 rounded-full" />
                <Skeleton className="h-5 w-14 rounded-full" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-9 min-w-[80px] flex-1 rounded-xl" />
              <Skeleton className="h-9 w-9 rounded-xl sm:w-20" />
              <Skeleton className="h-9 w-9 rounded-xl sm:w-20" />
              <Skeleton className="h-9 w-9 rounded-xl sm:w-24" />
            </div>
            <div className="flex justify-end">
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminSubscriptionsPage() {
  const dispatch = useAppDispatch()
  const now = useNow()
  const currentProfile = useAppSelector((state) => state.auth.profile)
  const { setUsersCount } = useTabCounts()

  const subsQuery = useAdminSubscriptionsQuery()
  const phoneQuery = useAdminGetPaymentPhoneQuery()
  const [updateSubscription] = useAdminUpdateSubscriptionMutation()
  const [updateRole] = useAdminUpdateRoleMutation()
  const [deleteUser] = useAdminDeleteUserMutation()
  const [rejectRequest] = useAdminRejectSubscriptionRequestMutation()
  const [setPaymentPhone] = useAdminSetPaymentPhoneMutation()

  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [phoneDraft, setPhoneDraft] = useState('')
  const [phoneBusy, setPhoneBusy] = useState(false)
  const [busy, setBusy] = useState<{
    id: string
    action: BusyAction
  } | null>(null)
  const [resiliateTarget, setResiliateTarget] =
    useState<AdminSubscription | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminSubscription | null>(
    null,
  )

  const subs = useMemo(() => subsQuery.data ?? [], [subsQuery.data])
  const visibleSubs = useMemo(
    () => subs.filter((sub) => sub.id !== currentProfile?.id),
    [subs, currentProfile?.id],
  )

  useEffect(() => {
    if (!subsQuery.isLoading && !subsQuery.error) {
      setUsersCount(visibleSubs.length)
    }
  }, [subsQuery.isLoading, subsQuery.error, visibleSubs.length, setUsersCount])

  useEffect(() => {
    if (!subsQuery.data) return
    setDrafts((prev) => {
      let changed = false
      const next = { ...prev }
      for (const row of subsQuery.data ?? []) {
        if (next[row.id] !== undefined) continue
        if (row.pendingRequest) {
          next[row.id] = String(row.pendingRequest.days)
          changed = true
        } else if (
          row.subscriptionStatus === 'ACTIVE' &&
          row.subscriptionDays != null
        ) {
          next[row.id] = String(row.subscriptionDays)
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [subsQuery.data])

  useEffect(() => {
    if (phoneQuery.data) {
      setPhoneDraft(phoneQuery.data.phone ?? '')
    }
  }, [phoneQuery.data])

  const anyError = subsQuery.error ?? phoneQuery.error ?? null
  const loading = subsQuery.isLoading && !subsQuery.data

  const refetchAll = () => {
    void subsQuery.refetch()
    void phoneQuery.refetch()
  }

  const showError = (err: unknown, fallback: string) => {
    dispatch(
      pushToast({
        type: 'error',
        message: getErrorMessage(err, fallback),
      }),
    )
  }

  const onSavePhone = async () => {
    const value = phoneDraft.trim()
    if (value.length < 5) {
      dispatch(
        pushToast({
          type: 'error',
          message: 'Saisissez un numéro d’au moins 5 caractères.',
        }),
      )
      return
    }
    setPhoneBusy(true)
    try {
      const res = await setPaymentPhone(value).unwrap()
      setPhoneDraft(res.phone)
      dispatch(
        pushToast({
          type: 'success',
          message: 'Le numéro de paiement a été mis à jour.',
        }),
      )
    } catch (err) {
      showError(err, 'Action impossible.')
    } finally {
      setPhoneBusy(false)
    }
  }

  const onActivate = async (sub: AdminSubscription) => {
    if (busy) return
    const raw = (drafts[sub.id] ?? '').trim()
    const days = Number.parseInt(raw, 10)
    if (!Number.isFinite(days) || days < 1 || days > 365) {
      dispatch(
        pushToast({
          type: 'error',
          message: 'Saisissez un nombre de jours entre 1 et 365.',
        }),
      )
      return
    }
    setBusy({ id: sub.id, action: 'activate' })
    try {
      const updated = await updateSubscription({
        id: sub.id,
        subscriptionStatus: 'ACTIVE',
        durationDays: days,
      }).unwrap()
      setDrafts((prev) => ({
        ...prev,
        [sub.id]: String(updated.subscriptionDays ?? days),
      }))
      dispatch(
        pushToast({
          type: 'success',
          message: `Abonnement de ${sub.email} activé pour ${updated.subscriptionDays ?? days} jour${(updated.subscriptionDays ?? days) > 1 ? 's' : ''}.`,
        }),
      )
    } catch (err) {
      showError(err, 'Action impossible.')
    } finally {
      setBusy(null)
    }
  }

  const onToggleRole = async (sub: AdminSubscription, next: boolean) => {
    if (busy) return
    const role: 'ADMIN' | 'USER' = next ? 'ADMIN' : 'USER'
    setBusy({ id: sub.id, action: 'role' })
    try {
      await updateRole({ id: sub.id, role }).unwrap()
      dispatch(
        pushToast({
          type: 'success',
          message: `Rôle mis à jour : ${next ? 'Administrateur' : 'Utilisateur'}.`,
        }),
      )
    } catch (err) {
      showError(err, 'Action impossible.')
    } finally {
      setBusy(null)
    }
  }

  const onConfirmResiliate = async () => {
    const target = resiliateTarget
    if (!target || busy) return
    const pending = target.pendingRequest
    setBusy({ id: target.id, action: 'resiliate' })
    try {
      if (pending) {
        await rejectRequest(pending.id).unwrap()
        setDrafts((prev) => {
          const next = { ...prev }
          if (
            target.subscriptionStatus === 'ACTIVE' &&
            target.subscriptionDays != null
          ) {
            next[target.id] = String(target.subscriptionDays)
          } else {
            delete next[target.id]
          }
          return next
        })
        dispatch(
          pushToast({
            type: 'success',
            message: `Demande de ${target.email} rejetée.`,
          }),
        )
      } else {
        await updateSubscription({
          id: target.id,
          subscriptionStatus: 'CANCELLED',
        }).unwrap()
        setDrafts((prev) => {
          const next = { ...prev }
          delete next[target.id]
          return next
        })
        dispatch(
          pushToast({
            type: 'success',
            message: `Abonnement de ${target.email} résilié.`,
          }),
        )
      }
      setResiliateTarget(null)
    } catch (err) {
      showError(err, 'Action impossible.')
    } finally {
      setBusy(null)
    }
  }

  const onConfirmDelete = async () => {
    const target = deleteTarget
    if (!target || busy) return
    setBusy({ id: target.id, action: 'delete' })
    try {
      await deleteUser(target.id).unwrap()
      setDrafts((prev) => {
        const next = { ...prev }
        delete next[target.id]
        return next
      })
      dispatch(
        pushToast({
          type: 'success',
          message: `Compte ${target.email} supprimé.`,
        }),
      )
      setDeleteTarget(null)
    } catch (err) {
      showError(err, 'Suppression impossible.')
    } finally {
      setBusy(null)
    }
  }

  const resiliateIsReject = Boolean(resiliateTarget?.pendingRequest)
  const resiliating =
    busy?.action === 'resiliate' && busy.id === resiliateTarget?.id
  const deleting = busy?.action === 'delete' && busy.id === deleteTarget?.id

  return (
    <div>
      {loading ? (
        <SubscriptionsSkeleton />
      ) : (
        <div className="flex flex-col md:gap-4">
          {anyError ? (
            <div className="mb-3 flex flex-col gap-2 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger sm:flex-row sm:items-center sm:justify-between md:mb-0">
              <span className="flex items-start gap-2">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                {getErrorMessage(
                  anyError,
                  'Certaines informations n’ont pas pu être chargées.',
                )}
              </span>
              <button
                type="button"
                onClick={refetchAll}
                className="shrink-0 self-start font-bold underline sm:self-auto"
              >
                Réessayer
              </button>
            </div>
          ) : null}

          <section className="min-w-0 border-b border-line bg-white p-4 sm:p-5 md:rounded-2xl md:border">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Phone className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">
                  Numéro de paiement
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Ce numéro est affiché aux utilisateurs pour envoyer leur
                  paiement.
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <TextField
                containerClassName="min-w-0 flex-1"
                placeholder="Numéro de téléphone"
                type="tel"
                inputMode="tel"
                value={formatPhone(phoneDraft)}
                onChange={(event) =>
                  setPhoneDraft(event.target.value.replace(/\D/g, ''))
                }
                disabled={phoneBusy || phoneQuery.isLoading}
              />
              <Button
                onClick={() => void onSavePhone()}
                disabled={
                  phoneBusy ||
                  phoneQuery.isLoading ||
                  !phoneDraft.trim() ||
                  phoneQuery.isError
                }
                loading={phoneBusy}
                icon={<Check className="h-4 w-4" />}
              >
                Enregistrer
              </Button>
            </div>
          </section>

          {subsQuery.error && subs.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Chargement impossible"
              subtitle={getErrorMessage(
                subsQuery.error,
                'Impossible de charger les abonnements.',
              )}
              className="my-4 md:my-0"
              action={
                <Button variant="outline" onClick={refetchAll}>
                  Réessayer
                </Button>
              }
            />
          ) : visibleSubs.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Aucun utilisateur"
              subtitle="Aucun utilisateur à gérer pour le moment."
              className="my-4 md:my-0"
            />
          ) : (
            <div className="flex flex-col md:grid md:grid-cols-1 md:gap-4 xl:grid-cols-2">
              {visibleSubs.map((sub) => {
                const status = sub.subscriptionStatus ?? 'TRIAL'
                const statusLabel = SUBSCRIPTION_LABELS[status] ?? status
                const statusBadge = SUBSCRIPTION_BADGES[status] ?? 'amber'
                const subBusy = busy?.id === sub.id
                const left = daysLeft(sub.subscriptionExpiresAt, now)
                const pending = sub.pendingRequest
                const activateDisabled =
                  subBusy ||
                  (sub.subscriptionStatus === 'ACTIVE' && !pending)
                const resiliateDisabled =
                  subBusy ||
                  (!pending && sub.subscriptionStatus === 'CANCELLED')

                return (
                  <article
                    key={sub.id}
                    className="flex min-w-0 flex-col gap-3 border-b border-line bg-white p-4 md:rounded-2xl md:border"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/admin/users/${encodeURIComponent(sub.id)}/monitors`}
                        state={{ email: sub.email }}
                        title="Voir les surveillances de cet utilisateur"
                        className="group min-w-0 flex-1 overflow-hidden text-[15px] font-bold text-ink hover:text-primary"
                      >
                        <MarqueeText
                          text={sub.email}
                          className="font-bold text-ink group-hover:text-primary group-hover:underline"
                        />
                      </Link>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[11px] font-semibold text-ink-secondary">
                          Admin
                        </span>
                        <Switch
                          checked={sub.role === 'ADMIN'}
                          disabled={subBusy}
                          label={`Rôle admin pour ${sub.email}`}
                          onChange={(next) => void onToggleRole(sub, next)}
                        />
                        <Badge tone={statusBadge}>{statusLabel}</Badge>
                      </div>
                    </div>

                    {left != null || pending ? (
                      <div className="flex flex-col gap-1.5 rounded-xl bg-input/70 px-3 py-2.5">
                        {left != null ? (
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            {left > 0
                              ? `Fin : ${formatDateShort(sub.subscriptionExpiresAt)} · ${left} jour${left > 1 ? 's' : ''} restant${left > 1 ? 's' : ''}`
                              : `Expiré le ${formatDateShort(sub.subscriptionExpiresAt)}`}
                          </p>
                        ) : null}
                        {pending ? (
                          <div className="rounded-lg bg-amber-soft/70 px-2.5 py-2 text-xs leading-relaxed text-ink-secondary">
                            <p className="font-bold text-amber">
                              Demande en attente · {pending.days} jour
                              {pending.days > 1 ? 's' : ''}
                            </p>
                            <p className="mt-1 break-words">
                              Réf :{' '}
                              <span className="font-semibold break-all text-ink">
                                {pending.paymentReference}
                              </span>{' '}
                              · Envoyé depuis{' '}
                              {formatPhone(pending.senderPhone)} · le{' '}
                              {formatDate(pending.createdAt)}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="min-w-[80px] flex-1">
                        <TextField
                          className="h-9"
                          aria-label={`Nombre de jours pour ${sub.email}`}
                          placeholder="Jours"
                          type="number"
                          min={1}
                          max={365}
                          inputMode="numeric"
                          value={drafts[sub.id] ?? ''}
                          onChange={(event) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [sub.id]: event.target.value,
                            }))
                          }
                          disabled={subBusy}
                        />
                      </div>
                      <Button
                        size="sm"
                        variant="soft"
                        className="shrink-0 px-2.5 sm:px-3"
                        aria-label="Activer"
                        title="Activer"
                        disabled={activateDisabled}
                        loading={busy?.id === sub.id && busy.action === 'activate'}
                        icon={<Check className="h-3.5 w-3.5" />}
                        onClick={() => void onActivate(sub)}
                      >
                        <span className="hidden sm:inline">Activer</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="dangerOutline"
                        className="shrink-0 px-2.5 sm:px-3"
                        aria-label={pending ? 'Rejeter' : 'Résilier'}
                        title={pending ? 'Rejeter' : 'Résilier'}
                        disabled={resiliateDisabled}
                        loading={
                          busy?.id === sub.id && busy.action === 'resiliate'
                        }
                        icon={<X className="h-3.5 w-3.5" />}
                        onClick={() => setResiliateTarget(sub)}
                      >
                        <span className="hidden sm:inline">
                          {pending ? 'Rejeter' : 'Résilier'}
                        </span>
                      </Button>
                      <Button
                        size="sm"
                        variant="dangerOutline"
                        className="shrink-0 px-2.5 sm:px-3"
                        aria-label="Supprimer"
                        title="Supprimer"
                        disabled={subBusy}
                        loading={busy?.id === sub.id && busy.action === 'delete'}
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => setDeleteTarget(sub)}
                      >
                        <span className="hidden sm:inline">Supprimer</span>
                      </Button>
                    </div>

                    <div className="flex justify-end">
                      <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                        <SlidersHorizontal className="h-3 w-3" />
                        {sub.monitorCount} surveillance
                        {sub.monitorCount > 1 ? 's' : ''}
                      </span>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(resiliateTarget)}
        title={
          resiliateIsReject
            ? 'Rejeter la demande ?'
            : 'Résilier l’abonnement ?'
        }
        description={
          resiliateIsReject
            ? `La demande d’abonnement de ${resiliateTarget?.email ?? ''} sera rejetée.`
            : `L’abonnement de ${resiliateTarget?.email ?? ''} sera résilié.`
        }
        confirmLabel={resiliateIsReject ? 'Rejeter' : 'Résilier'}
        loading={resiliating}
        onCancel={() => {
          if (!resiliating) setResiliateTarget(null)
        }}
        onConfirm={() => void onConfirmResiliate()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Supprimer l’utilisateur ?"
        description={`Le compte ${deleteTarget?.email ?? ''} et toutes ses données seront supprimés définitivement.`}
        confirmLabel="Supprimer"
        loading={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null)
        }}
        onConfirm={() => void onConfirmDelete()}
      />
    </div>
  )
}
