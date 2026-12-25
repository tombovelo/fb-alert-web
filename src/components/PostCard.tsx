import {
  Building2,
  Calendar,
  ExternalLink,
  Heart,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useToggleFavoriteMutation } from '../api/api'
import { getErrorMessage } from '../api/client'
import type { NewsItem } from '../api/types'
import { useAppDispatch } from '../app/hooks'
import { pushToast } from '../features/uiSlice'
import { formatPrice, timeAgo } from '../lib/format'
import { SOURCE_LABELS } from '../lib/labels'
import { Badge } from './ui/Badge'
import { ImageWithFallback } from './ui/ImageWithFallback'
import { MarqueeText } from './ui/MarqueeText'

export function PostCard({
  item,
  now,
  onFavoriteChange,
}: {
  item: NewsItem
  now: number
  onFavoriteChange?: (favorited: boolean, item: NewsItem) => void
}) {
  const dispatch = useAppDispatch()
  const [toggleFavorite] = useToggleFavoriteMutation()
  const [favorited, setFavorited] = useState(item.favorited)

  useEffect(() => {
    setFavorited(item.favorited)
  }, [item.id, item.favorited])

  if (!item?.source) return null

  const openPost = () => {
    if (item.url) {
      window.open(item.url, '_blank', 'noopener,noreferrer')
    }
  }

  const onFavorite = async () => {
    const next = !favorited
    setFavorited(next)
    try {
      const res = await toggleFavorite(item.id).unwrap()
      setFavorited(res.favorited)
      onFavoriteChange?.(res.favorited, item)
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

  const preview = item.aiSummary?.trim() || item.rawContent?.trim() || ''
  const date = item.publishedAt ?? item.createdAt
  const sourceLabel = SOURCE_LABELS[item.source.type] ?? item.source.type
  const entityName = (item.sourceLabel ?? item.source.name)?.trim()
  const title = item.title?.trim()

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={openPost}
      onKeyDown={(event) => {
        if (event.key === 'Enter') openPost()
      }}
      className="flex cursor-pointer flex-col overflow-hidden border-b border-line bg-white transition-shadow hover:shadow-md md:rounded-2xl md:border"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        {entityName ? (
          <div className="flex min-w-0 items-center gap-1.5 text-primary">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <MarqueeText
              text={entityName}
              className="text-[13px] font-bold"
            />
          </div>
        ) : null}

        {title ? (
          <h3 className="line-clamp-2 text-[15px] font-bold text-ink">{title}</h3>
        ) : null}

        <ImageWithFallback
          src={item.imageUrl}
          alt={title || 'Publication FB'}
          className="h-44 w-full rounded-xl"
        />

        {preview ? (
          <p className="line-clamp-4 text-[13px] leading-relaxed text-ink-secondary">
            {preview}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-muted">
          {item.author?.trim() ? (
            <span className="flex min-w-0 items-center gap-1">
              <UserRound className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{item.author.trim()}</span>
            </span>
          ) : null}
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {timeAgo(date, now)}
          </span>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          {item.extractedPrice != null ? (
            <Badge tone="green">{formatPrice(item.extractedPrice)}</Badge>
          ) : null}
          <Badge tone="gray">{sourceLabel}</Badge>
          {item.url ? (
            <Badge tone="green">
              <ExternalLink className="h-3 w-3" />
              Voir
            </Badge>
          ) : null}
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              void onFavorite()
            }}
            aria-label={
              favorited ? 'Retirer des favoris' : 'Ajouter aux favoris'
            }
            className="ml-auto flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-input"
          >
            <Heart
              className={`h-[18px] w-[18px] ${
                favorited ? 'fill-danger text-danger' : 'text-ink-muted'
              }`}
            />
          </button>
        </div>
      </div>
    </article>
  )
}
