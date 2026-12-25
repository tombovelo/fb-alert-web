import {
  Building2,
  Calendar,
  CircleAlert,
  ExternalLink,
  Heart,
  Phone,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useGetAlertQuery, useToggleFavoriteMutation } from '../api/api'
import { getErrorMessage } from '../api/client'
import { useAppDispatch } from '../app/hooks'
import { pushToast } from '../features/uiSlice'
import { ImageWithFallback } from '../components/ui/ImageWithFallback'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Chip } from '../components/ui/Chip'
import { EmptyState } from '../components/ui/Feedback'
import { PageHeader } from '../components/ui/PageHeader'
import { PageLoader } from '../components/ui/Spinner'
import {
  formatDate,
  formatPercent,
  formatPhone,
  formatPrice,
  timeAgo,
} from '../lib/format'
import { SOURCE_LABELS } from '../lib/labels'
import { useNow } from '../lib/hooks'

export function AlertDetailPage() {
  const { id } = useParams<{ id: string }>()
  const now = useNow()
  const dispatch = useAppDispatch()
  const {
    data: alert,
    isLoading,
    error,
    refetch,
  } = useGetAlertQuery(id ?? '', { skip: !id })
  const [toggleFavorite] = useToggleFavoriteMutation()
  const [favorited, setFavorited] = useState(false)

  useEffect(() => {
    if (alert) setFavorited(alert.favorited)
  }, [alert])

  const onFavorite = async () => {
    if (!alert) return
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

  if (isLoading) {
    return (
      <div>
        <PageHeader title="Détail de l’alerte" backTo="/alerts" />
        <PageLoader />
      </div>
    )
  }

  if (error || !alert) {
    return (
      <div>
        <PageHeader title="Détail de l’alerte" backTo="/alerts" />
        <EmptyState
          icon={CircleAlert}
          title="Alerte introuvable"
          subtitle={getErrorMessage(error, 'Impossible de charger cette alerte.')}
          action={
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => void refetch()}>
                Réessayer
              </Button>
              <Link to="/alerts">
                <Button variant="primary">Retour aux alertes</Button>
              </Link>
            </div>
          }
        />
      </div>
    )
  }

  const price = formatPrice(alert.post.extractedPrice)
  const confidence = formatPercent(alert.confidence)
  const sourceLabel = SOURCE_LABELS[alert.source.type] ?? alert.source.type
  const entityName =
    (alert.sourceLabel ?? alert.source.name)?.trim() || alert.source.url
  const author = alert.post.author?.trim()
  const title = alert.post.title?.trim()

  return (
    <div>
      <PageHeader
        title="Détail de l’alerte"
        subtitle={timeAgo(alert.detectedAt, now)}
        backTo="/alerts"
        actions={
          <>
            <Button
              variant={favorited ? 'dangerOutline' : 'outline'}
              size="sm"
              onClick={() => void onFavorite()}
              icon={
                <Heart
                  className={`h-4 w-4 ${
                    favorited ? 'fill-danger text-danger' : ''
                  }`}
                />
              }
            >
              {favorited ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            </Button>
            {alert.post.url ? (
              <Button
                size="sm"
                onClick={() =>
                  window.open(
                    alert.post.url ?? '',
                    '_blank',
                    'noopener,noreferrer',
                  )
                }
                icon={<ExternalLink className="h-4 w-4" />}
              >
                Ouvrir sur FB
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-col gap-3 p-4 sm:p-5">
            {alert.source.type !== 'MARKETPLACE' ? (
              <div className="flex items-center gap-1.5 text-primary">
                <Building2 className="h-4 w-4 shrink-0" />
                <span className="truncate text-sm font-bold">{entityName}</span>
              </div>
            ) : null}

            {title ? (
              <h2 className="text-xl font-extrabold tracking-tight text-ink">
                {title}
              </h2>
            ) : null}

            <ImageWithFallback
              src={alert.post.imageUrl}
              alt={title || 'Publication FB'}
              className="max-h-[420px] w-full rounded-xl"
            />

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
              {author ? (
                <span className="flex items-center gap-1">
                  <UserRound className="h-3.5 w-3.5" />
                  {author}
                </span>
              ) : null}
              {alert.post.publishedAt ? (
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Publié le {formatDate(alert.post.publishedAt)}
                </span>
              ) : null}
              <span>Détecté {timeAgo(alert.detectedAt, now)}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {price ? <Badge tone="green">{price}</Badge> : null}
              <Badge tone="gray">{sourceLabel}</Badge>
              {confidence ? (
                <Badge tone="amber">Confiance {confidence}</Badge>
              ) : null}
              {alert.post.phone ? (
                <Badge tone="green">
                  <Phone className="h-3 w-3" />
                  {formatPhone(alert.post.phone)}
                </Badge>
              ) : null}
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="rounded-2xl border border-line bg-white p-4 sm:p-5">
            <h3 className="text-sm font-bold text-ink">Résumé IA</h3>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink-secondary">
              {alert.post.aiSummary?.trim() ||
                'Aucun résumé IA disponible pour cette publication.'}
            </p>
          </section>

          <section className="rounded-2xl border border-line bg-white p-4 sm:p-5">
            <h3 className="text-sm font-bold text-ink">
              Texte de la publication
            </h3>
            <p className="mt-2 max-h-[320px] overflow-y-auto text-sm leading-relaxed whitespace-pre-line text-ink-secondary">
              {alert.post.text?.trim() || 'Texte indisponible.'}
            </p>
          </section>

          <section className="rounded-2xl border border-line bg-white p-4 sm:p-5">
            <h3 className="text-sm font-bold text-ink">Critères du moniteur</h3>
            <div className="mt-3 flex flex-col gap-3">
              <div>
                <p className="mb-1.5 text-[11px] font-bold tracking-wide text-ink-muted uppercase">
                  Mots-clés
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {alert.monitor.keywords.length > 0 ? (
                    alert.monitor.keywords.map((keyword) => (
                      <Chip key={keyword} label={keyword} />
                    ))
                  ) : (
                    <span className="text-xs text-ink-muted">Aucun</span>
                  )}
                </div>
              </div>
              {alert.monitor.negativeKeywords.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-[11px] font-bold tracking-wide text-ink-muted uppercase">
                    Exclusions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {alert.monitor.negativeKeywords.map((keyword) => (
                      <Chip key={keyword} label={keyword} tone="red" />
                    ))}
                  </div>
                </div>
              ) : null}
              {alert.monitor.minPrice != null ||
              alert.monitor.maxPrice != null ? (
                <div className="text-xs text-ink-secondary">
                  Fourchette de prix :{' '}
                  {alert.monitor.minPrice != null
                    ? formatPrice(alert.monitor.minPrice)
                    : '0 Ar'}{' '}
                  –{' '}
                  {alert.monitor.maxPrice != null
                    ? formatPrice(alert.monitor.maxPrice)
                    : '∞'}
                </div>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-4 sm:p-5">
            <h3 className="text-sm font-bold text-ink">Source</h3>
            <a
              href={alert.source.url}
              target="_blank"
              rel="noreferrer"
              className="mt-2 flex items-start gap-1.5 text-sm font-medium break-all text-primary hover:underline"
            >
              <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {alert.source.url}
            </a>
          </section>
        </div>
      </div>
    </div>
  )
}
