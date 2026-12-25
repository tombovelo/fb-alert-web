import { Heart } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLazyListFavoritesQuery } from '../api/api'
import { getErrorMessage } from '../api/client'
import type { NewsItem } from '../api/types'
import { PostCard } from '../components/PostCard'
import { Button } from '../components/ui/Button'
import {
  EmptyState,
  ListSkeleton,
  LoadMoreSkeleton,
} from '../components/ui/Feedback'
import { useTabCounts } from '../features/tabCounts'
import { useInfiniteScroll, useNow } from '../lib/hooks'

function dedupe(list: NewsItem[]): NewsItem[] {
  const seen = new Set<string>()
  return list.filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

export function FavoritesPage() {
  const { setFavoritesCount } = useTabCounts()
  const now = useNow()
  const [trigger] = useLazyListFavoritesQuery()
  const [items, setItems] = useState<NewsItem[]>([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [initialLoading, setInitialLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestIdRef = useRef(0)

  const load = useCallback(
    async (targetPage: number, replace: boolean) => {
      const requestId = ++requestIdRef.current
      setError(null)
      if (replace) {
        setItems([])
        setPage(1)
        setPages(1)
      }
      try {
        const res = await trigger({ page: targetPage, limit: 20 }).unwrap()
        if (requestId !== requestIdRef.current) return
        setPages(res.pages)
        setPage(res.page)
        setItems((prev) =>
          replace ? dedupe(res.items) : dedupe([...prev, ...res.items]),
        )
      } catch (err) {
        if (requestId !== requestIdRef.current) return
        setError(getErrorMessage(err, 'Chargement impossible.'))
      } finally {
        if (requestId === requestIdRef.current && replace) {
          setInitialLoading(false)
        }
      }
    },
    [trigger],
  )

  useEffect(() => {
    void load(1, true)
  }, [load])

  useEffect(() => {
    if (!initialLoading && (!error || items.length > 0)) {
      setFavoritesCount(items.length)
    }
  }, [error, initialLoading, items.length, setFavoritesCount])

  const onLoadMore = async () => {
    if (loadingMore || page >= pages) return
    setLoadingMore(true)
    await load(page + 1, false)
    setLoadingMore(false)
  }

  useInfiniteScroll(
    () => void onLoadMore(),
    page < pages && !loadingMore,
  )

  return (
    <div className="flex min-h-[calc(100dvh_-_4.75rem)] flex-col -mb-[7.25rem] md:min-h-[calc(100dvh_-_1.75rem)] md:-mb-[3.75rem]">
      {error && items.length > 0 ? (
        <div className="mb-4 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {initialLoading ? (
        <ListSkeleton />
      ) : error && items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Chargement impossible"
          subtitle={error}
          action={
            <Button variant="outline" onClick={() => void load(1, true)}>
              Réessayer
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          className="flex-1 pb-[8.25rem]! md:pb-[5.25rem]!"
          icon={Heart}
          title="Aucun favori"
          subtitle="Cliquez sur le cœur d’une alerte ou d’une publication pour la retrouver ici."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <PostCard
              key={item.id}
              item={item}
              now={now}
              onFavoriteChange={(favorited, changed) => {
                if (!favorited) {
                  setItems((prev) =>
                    prev.filter((row) => row.id !== changed.id),
                  )
                }
              }}
            />
          ))}
          {loadingMore ? <LoadMoreSkeleton itemCount={items.length} /> : null}
        </div>
      )}
    </div>
  )
}
