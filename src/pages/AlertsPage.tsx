import { Bell, RefreshCw, Search, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLazyListAlertsQuery } from '../api/api'
import { getErrorMessage } from '../api/client'
import type { AlertItem, SourceType } from '../api/types'
import { useAppSelector } from '../app/hooks'
import { AlertCard } from '../components/AlertCard'
import { Button } from '../components/ui/Button'
import { Chip } from '../components/ui/Chip'
import { EmptyState, ListSkeleton, LoadMoreSkeleton } from '../components/ui/Feedback'
import { TextField } from '../components/ui/TextField'
import { useTabCounts } from '../features/tabCounts'
import { useDebouncedValue, useInfiniteScroll, useNow } from '../lib/hooks'

const SOURCE_FILTERS: { key: SourceType | 'ALL'; label: string }[] = [
  { key: 'ALL', label: 'Toutes' },
  { key: 'MARKETPLACE', label: 'Marketplace' },
  { key: 'FEED', label: 'Fil' },
  { key: 'PAGE', label: 'Page' },
  { key: 'GROUP', label: 'Groupe' },
]

const LAST_24H_MS = 24 * 60 * 60 * 1000

function dedupe(list: AlertItem[]): AlertItem[] {
  const seen = new Set<string>()
  return list.filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

export function AlertsPage() {
  const isAdmin = useAppSelector((state) => state.auth.profile?.role === 'ADMIN')
  const { setAlertsCount } = useTabCounts()
  const [sourceType, setSourceType] = useState<SourceType | 'ALL'>('GROUP')
  const [search, setSearch] = useState('')
  const [uniqueOnly, setUniqueOnly] = useState(true)
  const appliedSearch = useDebouncedValue(search.trim(), 400)
  const now = useNow()

  const [trigger] = useLazyListAlertsQuery()
  const [items, setItems] = useState<AlertItem[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [aiEnabled, setAiEnabled] = useState(true)
  const [initialLoading, setInitialLoading] = useState(true)
  const [filterLoading, setFilterLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const firstLoadRef = useRef(true)
  const requestIdRef = useRef(0)

  const load = useCallback(
    async (cursor: string | null, replace: boolean) => {
      const requestId = ++requestIdRef.current
      setError(null)
      if (replace) {
        setItems([])
        setHasMore(false)
        setNextCursor(null)
      }
      try {
        const res = await trigger({
          limit: 20,
          cursor: cursor ?? undefined,
          sourceType: sourceType === 'ALL' ? undefined : sourceType,
          q: appliedSearch || undefined,
          unique: uniqueOnly || undefined,
          from:
            sourceType === 'ALL'
              ? undefined
              : new Date(Date.now() - LAST_24H_MS).toISOString(),
        }).unwrap()
        if (requestId !== requestIdRef.current) return
        setAiEnabled(res.aiEnabled)
        setHasMore(res.hasMore)
        setNextCursor(res.nextCursor)
        setItems((prev) =>
          replace ? dedupe(res.items) : dedupe([...prev, ...res.items]),
        )
      } catch (err) {
        if (requestId !== requestIdRef.current) return
        setError(getErrorMessage(err, 'Chargement impossible.'))
      }
    },
    [trigger, sourceType, appliedSearch, uniqueOnly],
  )

  useEffect(() => {
    let active = true
    const run = async () => {
      if (firstLoadRef.current) {
        setInitialLoading(true)
      } else {
        setFilterLoading(true)
      }
      await load(null, true)
      if (active) {
        firstLoadRef.current = false
        setInitialLoading(false)
        setFilterLoading(false)
      }
    }
    void run()
    return () => {
      active = false
    }
  }, [load])

  const loading = initialLoading || filterLoading || refreshing

  useEffect(() => {
    if (!loading && (!error || items.length > 0)) {
      setAlertsCount(items.length)
    }
  }, [error, items.length, loading, setAlertsCount])

  const onRefresh = async () => {
    setRefreshing(true)
    await load(null, true)
    setRefreshing(false)
  }

  const onLoadMore = async () => {
    if (loadingMore || !hasMore || !nextCursor) return
    setLoadingMore(true)
    await load(nextCursor, false)
    setLoadingMore(false)
  }

  const onUniqueChange = (checked: boolean) => {
    setUniqueOnly(checked)
    window.scrollTo(0, 0)
  }

  useInfiniteScroll(
    () => void onLoadMore(),
    hasMore && !loadingMore && !refreshing,
  )

  const hasFilter =
    sourceType !== 'ALL' || Boolean(appliedSearch) || uniqueOnly

  return (
    <div className="flex min-h-[calc(100dvh_-_11rem_-_env(safe-area-inset-bottom))] flex-col md:min-h-[calc(100dvh_-_5.5rem)]">
      <div className="sticky top-14 z-20 -mx-3 mb-2 flex flex-col gap-3 bg-[#F7F8FA]/95 px-3 pt-1 pb-3 backdrop-blur sm:-mx-5 sm:px-5 md:top-0 md:-mt-7 md:pt-7">
        <div className="flex items-center gap-2">
          <TextField
            containerClassName="min-w-0 flex-1"
            placeholder="Rechercher une alerte…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            leadingIcon={<Search className="h-4 w-4" />}
            trailing={
              search.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Effacer la recherche"
                  className="text-ink-muted hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : undefined
            }
          />
          <Button
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={refreshing || loading}
            aria-label="Actualiser"
            title="Actualiser"
            className="h-11 w-11 shrink-0"
            icon={
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              />
            }
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto pb-0.5">
            {SOURCE_FILTERS.filter(
              (filter) => filter.key !== 'FEED' || isAdmin,
            ).map((filter) => (
              <Chip
                key={filter.key}
                label={filter.label}
                active={sourceType === filter.key}
                size="md"
                onClick={() => setSourceType(filter.key)}
              />
            ))}
          </div>
          <label
            title="Afficher uniquement la publication la plus récente par texte identique"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink-secondary"
          >
            <input
              type="checkbox"
              checked={uniqueOnly}
              onChange={(event) => onUniqueChange(event.target.checked)}
              className="h-4 w-4 shrink-0 cursor-pointer accent-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            />
            Unique
          </label>
        </div>

      </div>

      {error && items.length > 0 ? (
        <div className="mb-4 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {loading ? (
        <ListSkeleton />
      ) : error && items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Chargement impossible"
          subtitle={error}
          action={
            <Button variant="outline" onClick={() => void load(null, true)}>
              Réessayer
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={Bell}
          title="Aucune alerte"
          subtitle={
            hasFilter
              ? 'Aucun résultat pour ces filtres. Essayez une autre recherche ou période.'
              : 'Les publications correspondant à vos critères apparaîtront ici.'
          }
        />
      ) : (
        <div className="flex flex-col border-t border-line md:grid md:grid-cols-2 md:gap-4 md:border-t-0 xl:grid-cols-3">
          {items.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              aiEnabled={aiEnabled}
              now={now}
            />
          ))}
          {loadingMore ? <LoadMoreSkeleton itemCount={items.length} /> : null}
        </div>
      )}
    </div>
  )
}
