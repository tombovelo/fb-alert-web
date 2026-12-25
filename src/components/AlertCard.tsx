import {
  Building2,
  Calendar,
  ChevronRight,
  ExternalLink,
  Heart,
  Phone,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToggleFavoriteMutation } from '../api/api'
import { getErrorMessage } from '../api/client'
import type { AlertItem } from '../api/types'
import { useAppDispatch } from '../app/hooks'
import { pushToast } from '../features/uiSlice'
import { formatPrice, timeAgo } from '../lib/format'
import { SOURCE_LABELS } from '../lib/labels'
import { Badge } from './ui/Badge'
import { ImageWithFallback } from './ui/ImageWithFallback'
import { MarqueeText } from './ui/MarqueeText'

function FavoriteButton({
  favorited,
  onToggle,
}: {
  favorited: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
      aria-label={favorited ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      className="ml-auto flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-input"
    >
      <Heart
        className={`h-[18px] w-[18px] ${
          favorited ? 'fill-danger text-danger' : 'text-ink-muted'
        }`}
      />
    </button>
  )
}

export function AlertCard({
  alert,
  aiEnabled,
  now,
}: {
  alert: AlertItem
  aiEnabled: boolean
  now: number
}) {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [toggleFavorite] = useToggleFavoriteMutation()
  const [favorited, setFavorited] = useState(alert.favorited)

  useEffect(() => {
    setFavorited(alert.favorited)
  }, [alert.id, alert.favorited])

  if (!alert?.post || !alert?.source) return null

  const onFavorite = async () => {
    const next = !favorited
    setFavorited(next)
    try {
      const res = await toggleFavorite(alert.post.id).unwrap()
      setFavorited(res.favorited)
    } catch (err) {
      setFavorited(!next)
      dispatch(
        pushToast({
          type: 'error',
          message: getErrorMessage(err, 'Action impossible.'),
        }),
      )
    }
  }

  const price = formatPrice(alert.post.extractedPrice)
  const title = alert.post.title?.trim()
  const sourceLabel = SOURCE_LABELS[alert.source.type] ?? alert.source.type
  const entityName = (alert.sourceLabel ?? alert.source.name)?.trim()

  if (!aiEnabled) {
    const preview = alert.post.text?.trim() ?? ''
    const date = alert.post.publishedAt ?? alert.detectedAt
    const author = alert.post.author?.trim()
    const isMarketplace = alert.source.type === 'MARKETPLACE'

    return (
      <article
        role="button"
        tabIndex={0}
        onClick={() => {
          if (alert.post.url) {
            window.open(alert.post.url, '_blank', 'noopener,noreferrer')
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && alert.post.url) {
            window.open(alert.post.url, '_blank', 'noopener,noreferrer')
          }
        }}
        className="flex cursor-pointer flex-col overflow-hidden border-b border-line bg-white transition-shadow hover:shadow-md md:rounded-2xl md:border"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
          {entityName && !isMarketplace ? (
            <div className="flex items-center gap-1.5 text-primary">
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <MarqueeText
                text={entityName}
                className="text-[13px] font-bold"
              />
            </div>
          ) : null}

          {title ? (
            <h3 className="line-clamp-2 text-[15px] font-bold text-ink">
              {title}
            </h3>
          ) : null}

          <ImageWithFallback
            src={alert.post.imageUrl}
            alt={title || 'Publication FB'}
            className="h-44 w-full rounded-xl"
          />

          {isMarketplace && alert.post.phone ? (
            <div className="flex items-center gap-1.5 text-primary">
              <Phone className="h-3.5 w-3.5" />
              <span className="text-[13px] font-bold">{alert.post.phone}</span>
            </div>
          ) : null}

          {!isMarketplace && preview ? (
            <p className="line-clamp-4 text-[13px] leading-relaxed text-ink-secondary">
              {preview}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-muted">
            {author ? (
              <span className="flex min-w-0 items-center gap-1">
                <UserRound className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{author}</span>
              </span>
            ) : null}
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {timeAgo(date, now)}
            </span>
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
            {price ? <Badge tone="green">{price}</Badge> : null}
            <Badge tone="gray">{sourceLabel}</Badge>
            {!isMarketplace && alert.post.url ? (
              <Badge tone="green">
                <ExternalLink className="h-3 w-3" />
                Voir
              </Badge>
            ) : null}
            <FavoriteButton favorited={favorited} onToggle={onFavorite} />
          </div>
        </div>
      </article>
    )
  }

  const preview =
    alert.post.aiSummary?.trim() ||
    alert.post.text?.trim() ||
    'Aucun résumé disponible.'
  const fullEntityName = entityName || alert.source.url
  const showSourceLine = alert.source.type !== 'MARKETPLACE'
  const author = alert.post.author?.trim()

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/alerts/${alert.id}`)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') navigate(`/alerts/${alert.id}`)
      }}
      className="flex cursor-pointer flex-col overflow-hidden border-b border-line bg-white transition-shadow hover:shadow-md md:rounded-2xl md:border"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        {showSourceLine ? (
          <div className="flex items-center gap-1.5 text-primary">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <MarqueeText
              text={fullEntityName}
              className="text-[13px] font-bold"
            />
          </div>
        ) : null}

        {title ? (
          <h3 className="line-clamp-1 text-[15px] font-bold text-ink">
            {title}
          </h3>
        ) : null}

        <div className="relative">
          <ImageWithFallback
            src={alert.post.imageUrl}
            alt={title || 'Publication FB'}
            className="h-44 w-full rounded-xl"
          />
          <span className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm">
            <ChevronRight className="h-4 w-4" />
          </span>
        </div>

        <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-secondary">
          {preview}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-muted">
          {author ? (
            <span className="flex min-w-0 items-center gap-1">
              <UserRound className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{author}</span>
            </span>
          ) : null}
          <span>{timeAgo(alert.detectedAt, now)}</span>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          {price ? <Badge tone="green">{price}</Badge> : null}
          <Badge tone="gray">{sourceLabel}</Badge>
        </div>
      </div>
    </article>
  )
}
