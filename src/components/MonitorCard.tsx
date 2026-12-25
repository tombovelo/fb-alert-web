import {
  Check,
  Clock,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react'
import type { Monitor } from '../api/types'
import { formatPrice, timeAgo } from '../lib/format'
import { SOURCE_LABELS } from '../lib/labels'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { Chip } from './ui/Chip'
import { MarqueeText } from './ui/MarqueeText'
import { cn } from './ui/cn'
import { InlineSpinner } from './ui/Spinner'
import { Switch } from './ui/Switch'

export type MonitorAction = 'toggle' | 'delete' | 'template'

type StateKey = 'active' | 'paused' | 'error'

const STATE_STYLES: Record<
  StateKey,
  { label: string; dot: string; badge: 'green' | 'gray' | 'red' }
> = {
  active: { label: 'Active', dot: 'bg-primary', badge: 'green' },
  paused: { label: 'Suspendue', dot: 'bg-ink-muted', badge: 'gray' },
  error: { label: 'Erreur', dot: 'bg-danger', badge: 'red' },
}

type MonitorCardProps = {
  monitor: Monitor
  now: number
  busyAction?: MonitorAction | null
  isAdmin: boolean
  subscriptionStatus: string
  limit: number
  monitorsCount: number
  isKept: boolean
  adminUserCount?: number
  onToggle: (monitor: Monitor, next: boolean) => void
  onDelete: (monitor: Monitor) => void
  onEdit: (monitor: Monitor) => void
  onTemplate: (monitor: Monitor, next: boolean) => void
}

export function MonitorCard({
  monitor,
  now,
  busyAction = null,
  isAdmin,
  subscriptionStatus,
  limit,
  monitorsCount,
  isKept,
  adminUserCount,
  onToggle,
  onDelete,
  onEdit,
  onTemplate,
}: MonitorCardProps) {
  const busy = busyAction !== null
  const sourceLabel = SOURCE_LABELS[monitor.source.type] ?? monitor.source.type
  const stateKey: StateKey =
    monitor.source.status === 'ERROR'
      ? 'error'
      : monitor.isActive
        ? 'active'
        : 'paused'
  const state = STATE_STYLES[stateKey]
  const switchOn = monitor.isActive && monitor.source.status !== 'ERROR'

  const subLapsed =
    !isAdmin &&
    (subscriptionStatus === 'EXPIRED' || subscriptionStatus === 'CANCELLED')
  const countLocked = !isAdmin && monitorsCount > limit && !isKept
  const switchDisabled = busy || subLapsed || countLocked
  const editLocked = subLapsed || countLocked
  const deleteLocked = !isAdmin && subLapsed
  const templateDisabled = busy || subLapsed

  const scrapedLabel = monitor.source.lastScrapedAt
    ? timeAgo(monitor.source.lastScrapedAt, now).replace(/^il y a /, '')
    : '—'

  const priceRange =
    monitor.minPrice != null || monitor.maxPrice != null
      ? `${monitor.minPrice != null ? formatPrice(monitor.minPrice) : '0 Ar'} – ${
          monitor.maxPrice != null ? formatPrice(monitor.maxPrice) : '∞'
        }`
      : null

  return (
    <article className="flex min-w-0 flex-col gap-3 border-b border-line bg-white p-4 md:rounded-2xl md:border">
      <div className="flex min-w-0 items-center gap-2">
        <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', state.dot)} />
        <MarqueeText
          as="h3"
          text={monitor.source.name?.trim() || monitor.source.url}
          className="text-[15px] font-bold text-ink"
        />
        <Badge tone={state.badge}>{state.label}</Badge>
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="text-[11px] font-bold tracking-wide text-ink-muted uppercase">
          Cherche
        </p>
        <div className="flex flex-wrap gap-1.5">
          {monitor.keywords.length > 0 ? (
            monitor.keywords.map((keyword) => (
              <Chip key={keyword} label={keyword} />
            ))
          ) : (
            <Chip label="Toutes les publications" tone="gray" />
          )}
        </div>
      </div>

      {monitor.characteristics.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold tracking-wide text-ink-muted uppercase">
              Caractéristiques
            </p>
            {monitor.characteristicsMin > 1 ? (
              <span className="text-[11px] font-semibold text-primary">
                au moins {monitor.characteristicsMin} mots
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {monitor.characteristics.map((value) => (
              <Chip key={value} label={value} />
            ))}
          </div>
        </div>
      ) : null}

      {monitor.locations.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-[11px] font-bold tracking-wide text-ink-muted uppercase">
            Lieu
          </p>
          <div className="flex flex-wrap gap-1.5">
            {monitor.locations.map((value) => (
              <Chip key={value} label={value} tone="gray" />
            ))}
          </div>
        </div>
      ) : null}

      {monitor.negativeKeywords.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-[11px] font-bold tracking-wide text-ink-muted uppercase">
            Mots-clés à exclure
          </p>
          <div className="flex flex-wrap gap-1.5">
            {monitor.negativeKeywords.map((keyword) => (
              <Chip key={keyword} label={keyword} tone="red" />
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 border-line pt-3 md:border-t">
        <button
          type="button"
          role="checkbox"
          aria-checked={monitor.isTemplate}
          aria-label="Utiliser comme modèle"
          disabled={templateDisabled}
          onClick={() => onTemplate(monitor, !monitor.isTemplate)}
          title="Utiliser comme modèle"
          className="flex items-center gap-2 text-xs text-ink-secondary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busyAction === 'template' ? (
            <InlineSpinner className="h-4 w-4 text-primary" />
          ) : (
            <span
              className={cn(
                'flex h-4 w-4 items-center justify-center rounded border',
                monitor.isTemplate
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-white',
              )}
            >
              {monitor.isTemplate ? <Check className="h-3 w-3" /> : null}
            </span>
          )}
        </button>

        <span className="min-w-0 flex-1 truncate text-xs text-ink-secondary">
          {sourceLabel}
          {priceRange ? ` · ${priceRange}` : ''}
        </span>

        {adminUserCount != null ? (
          <Badge tone="gray">
            <Users className="h-3 w-3" />
            {adminUserCount}
          </Badge>
        ) : null}

        <span className="flex items-center gap-1 text-[11px] text-ink-muted">
          <Clock className="h-3 w-3" />
          {scrapedLabel}
        </span>

        <Badge tone="green">{monitor.matchedCount}</Badge>

        <div className="flex h-6 w-11 items-center justify-center">
          {busyAction === 'toggle' ? (
            <InlineSpinner className="h-4 w-4 text-primary" />
          ) : (
            <Switch
              checked={switchOn}
              disabled={switchDisabled}
              label={switchOn ? 'Mettre en pause' : 'Activer'}
              onChange={(next) => onToggle(monitor, next)}
            />
          )}
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={busy || editLocked}
          icon={<Pencil className="h-3.5 w-3.5" />}
          onClick={() => onEdit(monitor)}
        >
          Modifier
        </Button>
        <Button
          variant="dangerOutline"
          size="sm"
          className="flex-1"
          disabled={busy || deleteLocked}
          loading={busyAction === 'delete'}
          icon={<Trash2 className="h-3.5 w-3.5" />}
          onClick={() => onDelete(monitor)}
        >
          Supprimer
        </Button>
      </div>
    </article>
  )
}
