import type { ReactNode } from 'react'
import { cn } from './cn'

type BadgeTone = 'green' | 'gray' | 'red' | 'amber' | 'white'

const TONES: Record<BadgeTone, string> = {
  green: 'bg-primary-soft text-primary',
  gray: 'bg-input text-ink-secondary',
  red: 'bg-danger-soft text-danger',
  amber: 'bg-amber-soft text-amber',
  white: 'bg-white/90 text-ink',
}

export function Badge({
  tone = 'gray',
  children,
  className,
}: {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
