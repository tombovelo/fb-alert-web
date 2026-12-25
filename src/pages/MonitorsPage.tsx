import {
  Bell,
  CreditCard,
  Plus,
  Sparkles,
  Timer,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  useAdminOverviewQuery,
  useDeleteMonitorMutation,
  useListMonitorsQuery,
  useReactivateMonitorMutation,
  useSetAiEnabledMutation,
  useSetMonitorTemplateMutation,
  useUpdateMonitorMutation,
} from '../api/api'
import { getErrorMessage } from '../api/client'
import type { Monitor } from '../api/types'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { pushToast } from '../features/uiSlice'
import { MonitorCard, type MonitorAction } from '../components/MonitorCard'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState, ListSkeleton } from '../components/ui/Feedback'
import { Switch } from '../components/ui/Switch'
import { useNow } from '../lib/hooks'
import { formatDaysLeft, subscriptionDaysLeft } from '../lib/subscription'
import { useTabCounts } from '../features/tabCounts'

export function MonitorsPage() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { setMonitorsCount } = useTabCounts()
  const profile = useAppSelector((state) => state.auth.profile)
  const now = useNow()

  const {
    data,
    isLoading,
    error: listError,
    refetch,
  } = useListMonitorsQuery()
  const monitors = useMemo(() => data ?? [], [data])

  useEffect(() => {
    if (!isLoading && !listError) {
      setMonitorsCount(monitors.length)
    }
  }, [isLoading, listError, monitors.length, setMonitorsCount])

  const isAdmin = profile?.role === 'ADMIN'
  const { data: overview = [] } = useAdminOverviewQuery(undefined, {
    skip: !isAdmin,
  })

  const [updateMonitor] = useUpdateMonitorMutation()
  const [reactivateMonitor] = useReactivateMonitorMutation()
  const [setTemplate] = useSetMonitorTemplateMutation()
  const [deleteMonitor] = useDeleteMonitorMutation()
  const [setAiEnabled] = useSetAiEnabledMutation()

  const [busy, setBusy] = useState<{
    id: string
    action: MonitorAction
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Monitor | null>(null)
  const [aiEnabled, setAiEnabledState] = useState(
    () => profile?.aiEnabled ?? true,
  )
  const [aiBusy, setAiBusy] = useState(false)

  const subscriptionStatus = isAdmin
    ? 'ACTIVE'
    : (profile?.subscriptionStatus ?? 'TRIAL')
  const limit = isAdmin
    ? Infinity
    : subscriptionStatus === 'ACTIVE'
      ? Infinity
      : subscriptionStatus === 'TRIAL'
        ? 1
        : 0

  const keptIds = useMemo(
    () =>
      new Set(
        monitors
          .slice()
          .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1))
          .slice(0, Number.isFinite(limit) ? limit : monitors.length)
          .map((monitor) => monitor.id),
      ),
    [monitors, limit],
  )

  const templateId = useMemo(
    () => monitors.find((monitor) => monitor.isTemplate)?.id,
    [monitors],
  )
  const error = listError ? getErrorMessage(listError, 'Chargement impossible.') : null

  const onToggle = async (monitor: Monitor, next: boolean) => {
    setBusy({ id: monitor.id, action: 'toggle' })
    try {
      if (next && monitor.source.status === 'ERROR') {
        await reactivateMonitor(monitor.id).unwrap()
      } else {
        await updateMonitor({
          id: monitor.id,
          input: { isActive: next },
        }).unwrap()
      }
    } catch (err) {
      dispatch(
        pushToast({
          type: 'error',
          message: getErrorMessage(err, 'Action impossible.'),
        }),
      )
    } finally {
      setBusy(null)
    }
  }

  const onTemplate = async (monitor: Monitor, next: boolean) => {
    setBusy({ id: monitor.id, action: 'template' })
    try {
      await setTemplate({ id: monitor.id, isTemplate: next }).unwrap()
    } catch (err) {
      dispatch(
        pushToast({
          type: 'error',
          message: getErrorMessage(err, 'Action impossible.'),
        }),
      )
    } finally {
      setBusy(null)
    }
  }

  const onDeleteConfirm = async () => {
    if (!deleteTarget) return
    const target = deleteTarget
    setBusy({ id: target.id, action: 'delete' })
    try {
      await deleteMonitor(target.id).unwrap()
      setDeleteTarget(null)
      dispatch(
        pushToast({ type: 'success', message: 'Surveillance supprimée.' }),
      )
    } catch (err) {
      dispatch(
        pushToast({
          type: 'error',
          message: getErrorMessage(err, 'Suppression impossible.'),
        }),
      )
    } finally {
      setBusy(null)
    }
  }

  const onToggleAi = async (next: boolean) => {
    const previous = aiEnabled
    setAiEnabledState(next)
    setAiBusy(true)
    try {
      const res = await setAiEnabled(next).unwrap()
      setAiEnabledState(res.aiEnabled)
    } catch (err) {
      setAiEnabledState(previous)
      dispatch(
        pushToast({
          type: 'error',
          message: getErrorMessage(err, 'Action impossible.'),
        }),
      )
    } finally {
      setAiBusy(false)
    }
  }

  const daysLeft = profile ? subscriptionDaysLeft(profile, now) : null

  return (
    <div>
      {isAdmin && profile ? (
        <section className="mb-4 flex h-11 items-center gap-2.5 rounded-xl border border-line bg-white px-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-bold text-ink">Analyse IA</p>
            <p className="truncate text-[11px] text-ink-secondary">
              {aiEnabled
                ? 'Activée : résumés, prix et confiance générés par l’IA.'
                : 'Désactivée : texte brut, prix détecté localement.'}
            </p>
          </div>
          <Switch
            checked={aiEnabled}
            disabled={aiBusy}
            label="Analyse IA"
            onChange={(next) => void onToggleAi(next)}
          />
        </section>
      ) : null}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        {isAdmin ? (
          <Link
            to="/admin/subscriptions"
            className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-white px-3 transition-colors hover:border-primary/40"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Users className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-bold text-ink">Abonnements</p>
              <p className="truncate text-[11px] text-ink-secondary">
                Gérer les abonnements des utilisateurs
              </p>
            </div>
            <CreditCard className="h-4 w-4 shrink-0 text-ink-muted" />
          </Link>
        ) : (
          <Link
            to="/subscription"
            className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-white px-3 transition-colors hover:border-primary/40"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Timer className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-bold text-ink">Abonnement</p>
              <p className="truncate text-[11px] text-ink-secondary">
                {subscriptionStatus === 'ACTIVE'
                  ? daysLeft != null
                    ? `Actif · ${formatDaysLeft(daysLeft)}`
                    : 'Actif'
                  : subscriptionStatus === 'TRIAL'
                    ? `Essai · ${daysLeft != null ? formatDaysLeft(daysLeft) : 'en cours'}`
                    : 'Expiré · Voir mon abonnement et faire une demande'}
              </p>
            </div>
            <CreditCard className="h-4 w-4 shrink-0 text-ink-muted" />
          </Link>
        )}

        <Button
          onClick={() =>
            navigate(
              templateId
                ? `/monitors/new?templateId=${encodeURIComponent(templateId)}`
                : '/monitors/new',
            )
          }
          icon={<Plus className="h-4 w-4" />}
          className="shrink-0"
        >
          Nouvelle surveillance
        </Button>
      </div>

      {error && monitors.length > 0 ? (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="shrink-0 font-bold underline"
          >
            Réessayer
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <ListSkeleton />
      ) : error && monitors.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Chargement impossible"
          subtitle={error}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Réessayer
            </Button>
          }
        />
      ) : monitors.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Aucune surveillance"
          subtitle="Ajoutez une URL FB pour commencer à recevoir des alertes."
          action={
            <Button
              onClick={() =>
                navigate(
                  templateId
                    ? `/monitors/new?templateId=${encodeURIComponent(templateId)}`
                    : '/monitors/new',
                )
              }
              icon={<Plus className="h-4 w-4" />}
            >
              Nouvelle surveillance
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {monitors.map((monitor) => (
            <MonitorCard
              key={monitor.id}
              monitor={monitor}
              now={now}
              busyAction={busy?.id === monitor.id ? busy.action : null}
              isAdmin={isAdmin}
              subscriptionStatus={subscriptionStatus}
              limit={limit}
              monitorsCount={monitors.length}
              isKept={keptIds.has(monitor.id)}
              adminUserCount={
                isAdmin
                  ? overview.find((row) => row.id === monitor.sourceId)?.userCount
                  : undefined
              }
              onToggle={(item, next) => void onToggle(item, next)}
              onDelete={(item) => setDeleteTarget(item)}
              onEdit={(item) => navigate(`/monitors/${item.id}/edit`)}
              onTemplate={(item, next) => void onTemplate(item, next)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Supprimer la surveillance ?"
        description={`« ${
          deleteTarget?.source.name?.trim() || deleteTarget?.source.url || ''
        } » et ses mots-clés seront supprimés.`}
        confirmLabel="Supprimer"
        loading={busy?.action === 'delete'}
        onCancel={() => {
          if (busy?.action !== 'delete') setDeleteTarget(null)
        }}
        onConfirm={() => void onDeleteConfirm()}
      />
    </div>
  )
}
