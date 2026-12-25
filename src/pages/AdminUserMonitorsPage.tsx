import { Bell, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  useAdminDeleteUserMonitorMutation,
  useAdminListUserMonitorsQuery,
  useAdminReactivateUserMonitorMutation,
  useAdminSetUserMonitorTemplateMutation,
  useAdminUpdateUserMonitorMutation,
} from '../api/api'
import { getErrorMessage } from '../api/client'
import type { Monitor } from '../api/types'
import { useAppDispatch } from '../app/hooks'
import { pushToast } from '../features/uiSlice'
import { MonitorCard, type MonitorAction } from '../components/MonitorCard'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState, ListSkeleton } from '../components/ui/Feedback'
import { PageHeader } from '../components/ui/PageHeader'
import { useNow } from '../lib/hooks'

export function AdminUserMonitorsPage() {
  const { userId } = useParams<{ userId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const now = useNow()
  const email = (location.state as { email?: string } | null)?.email
  const encodedUserId = encodeURIComponent(userId ?? '')
  const basePath = `/admin/users/${encodedUserId}/monitors`

  const { data, isLoading, error: listError, refetch } =
    useAdminListUserMonitorsQuery(userId ?? '', { skip: !userId })
  const monitors = useMemo(() => data ?? [], [data])

  const [updateMonitor] = useAdminUpdateUserMonitorMutation()
  const [reactivateMonitor] = useAdminReactivateUserMonitorMutation()
  const [setTemplate] = useAdminSetUserMonitorTemplateMutation()
  const [deleteMonitor] = useAdminDeleteUserMonitorMutation()

  const [busy, setBusy] = useState<{
    id: string
    action: MonitorAction
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Monitor | null>(null)

  const templateId = useMemo(
    () => monitors.find((monitor) => monitor.isTemplate)?.id,
    [monitors],
  )
  const error = listError
    ? getErrorMessage(listError, 'Chargement impossible.')
    : null

  const goNew = () => {
    navigate(
      templateId
        ? `${basePath}/new?templateId=${encodeURIComponent(templateId)}`
        : `${basePath}/new`,
    )
  }

  const onToggle = async (monitor: Monitor, next: boolean) => {
    if (!userId) return
    setBusy({ id: monitor.id, action: 'toggle' })
    try {
      if (next && monitor.source.status === 'ERROR') {
        await reactivateMonitor({ userId, id: monitor.id }).unwrap()
      } else {
        await updateMonitor({
          userId,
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
    if (!userId) return
    setBusy({ id: monitor.id, action: 'template' })
    try {
      await setTemplate({ userId, id: monitor.id, isTemplate: next }).unwrap()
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
    if (!userId || !deleteTarget) return
    const target = deleteTarget
    setBusy({ id: target.id, action: 'delete' })
    try {
      await deleteMonitor({ userId, id: target.id }).unwrap()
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

  return (
    <div className="flex min-h-[calc(100dvh_-_4.75rem)] flex-col -mb-[7.25rem] md:min-h-[calc(100dvh_-_1.75rem)] md:-mb-[3.75rem]">
      <PageHeader
        title="Surveillances de l’utilisateur"
        subtitle={
          isLoading
            ? 'Chargement…'
            : `${email ? `${email} · ` : ''}${monitors.length} surveillance${monitors.length > 1 ? 's' : ''}`
        }
        backTo="/admin/subscriptions"
        actions={
          <Button size="sm" onClick={goNew} icon={<Plus className="h-3.5 w-3.5" />}>
            Nouvelle surveillance
          </Button>
        }
      />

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
          className="flex-1 pb-[15.25rem]! md:pb-[12.25rem]!"
          icon={Bell}
          title="Aucune surveillance"
          subtitle="Cet utilisateur n’a encore aucune surveillance configurée."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {monitors.map((monitor) => (
            <MonitorCard
              key={monitor.id}
              monitor={monitor}
              now={now}
              busyAction={busy?.id === monitor.id ? busy.action : null}
              isAdmin
              subscriptionStatus="ACTIVE"
              limit={Infinity}
              monitorsCount={monitors.length}
              isKept
              onToggle={(item, next) => void onToggle(item, next)}
              onDelete={(item) => setDeleteTarget(item)}
              onEdit={(item) =>
                navigate(`${basePath}/${encodeURIComponent(item.id)}/edit`)
              }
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
