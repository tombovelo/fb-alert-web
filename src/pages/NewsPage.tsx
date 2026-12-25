import { Newspaper, RefreshCw, Search, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLazyListPostsQuery } from '../api/api'
import { getErrorMessage } from '../api/client'
import type { NewsItem } from '../api/types'
import { PostCard } from '../components/PostCard'
import { Button } from '../components/ui/Button'
import { Chip } from '../components/ui/Chip'
import {
  EmptyState,
  ListSkeleton,
  LoadMoreSkeleton,
} from '../components/ui/Feedback'
import { TextField } from '../components/ui/TextField'
import { useTabCounts } from '../features/tabCounts'
import { useDebouncedValue, useInfiniteScroll, useNow } from '../lib/hooks'

type Period = 'all' | 'today'

const PERIODS: { key: Period; label: string }[] = [
  { key: 'all', label: 'Tout' },
  { key: 'today', label: "Aujourd'hui" },
]

function dedupe(list: NewsItem[]): NewsItem[] {
  const seen = new Set<string>()
  return list.filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

function startOfTodayIso(): string {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date.toISOString()
}

export function NewsPage() {
  const { setNewsCount } = useTabCounts()
  const [period, setPeriod] = useState<Period>('today')
  const [search, setSearch] = useState('')
  const appliedSearch = useDebouncedValue(search.trim(), 400)
  const now = useNow()

  const [trigger] = useLazyListPostsQuery()
  const [items, setItems] = useState<NewsItem[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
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
          from: period === 'today' ? startOfTodayIso() : undefined,
          q: appliedSearch || undefined,
        }).unwrap()
        if (requestId !== requestIdRef.current) return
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
    [trigger, period, appliedSearch],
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
      setNewsCount(items.length)
    }
  }, [error, items.length, loading, setNewsCount])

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

  useInfiniteScroll(
    () => void onLoadMore(),
    hasMore && !loadingMore && !refreshing,
  )

  return (
    <div className="flex min-h-[calc(100dvh_-_11rem_-_env(safe-area-inset-bottom))] flex-col md:min-h-[calc(100dvh_-_5.5rem)]">
      <div className="sticky top-14 z-20 -mx-3 mb-2 flex flex-col gap-3 bg-[#F7F8FA]/95 px-3 pt-1 pb-3 backdrop-blur sm:-mx-5 sm:px-5 md:top-0 md:-mt-7 md:pt-7">
        <TextField
          placeholder="Rechercher une publication…"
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

        <div className="flex items-center gap-2">
          <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-0.5">
            {PERIODS.map((item) => (
              <Chip
                key={item.key}
                label={item.label}
                active={period === item.key}
                size="md"
                onClick={() => setPeriod(item.key)}
              />
            ))}
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={refreshing || loading}
            aria-label="Actualiser"
            title="Actualiser"
            className="h-9 w-9"
            icon={
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              />
            }
          />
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
          icon={Newspaper}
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
          icon={Newspaper}
          title="Aucune publication"
          subtitle={
            appliedSearch
              ? `Aucun résultat pour « ${appliedSearch} ».`
              : 'Les publications de vos sources apparaîtront ici.'
          }
        />
      ) : (
        <div className="flex flex-col border-t border-line md:grid md:grid-cols-2 md:gap-4 md:border-t-0 xl:grid-cols-3">
          {items.map((item) => (
            <PostCard key={item.id} item={item} now={now} />
          ))}
          {loadingMore ? <LoadMoreSkeleton itemCount={items.length} /> : null}
        </div>
      )}
    </div>
  )
}
