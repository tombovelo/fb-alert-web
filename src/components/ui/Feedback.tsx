import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from './cn'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-input', className)} />
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex h-full flex-col border-b border-line bg-white p-4 md:rounded-2xl md:border',
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-8 rounded-lg" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="mt-4 h-40 w-full" />
      <Skeleton className="mt-3 h-4 w-3/4" />
      <Skeleton className="mt-2 h-4 w-1/2" />
      <div className="mt-auto flex items-center gap-2 pt-4">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
    </div>
  )
}

export function ListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="flex flex-col md:grid md:grid-cols-2 md:gap-4 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  )
}

export function LoadMoreSkeleton({ itemCount }: { itemCount: number }) {
  const neededMd = 2 - (itemCount % 2)
  const neededXl = 3 - (itemCount % 3)

  return (
    <>
      <CardSkeleton />
      <div
        className={cn(
          'hidden h-full',
          neededMd >= 2 && 'md:block',
          neededXl >= 2 && 'xl:block',
        )}
        aria-hidden="true"
      >
        <CardSkeleton />
      </div>
      <div
        className={cn('hidden h-full', neededXl >= 3 && 'xl:block')}
        aria-hidden="true"
      >
        <CardSkeleton />
      </div>
    </>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  subtitle,
  action,
  className,
}: {
  icon?: LucideIcon
  title: string
  subtitle?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center',
        className,
      )}
    >
      {Icon ? (
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-input text-ink-muted">
          <Icon className="h-6 w-6" />
        </div>
      ) : null}
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {subtitle ? (
        <p className="max-w-md text-sm leading-relaxed text-ink-secondary">
          {subtitle}
        </p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}
