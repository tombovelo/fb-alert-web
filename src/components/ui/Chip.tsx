import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from './cn'

export type ChipTone = 'green' | 'gray' | 'red' | 'amber'

type ChipProps = {
  label: ReactNode
  active?: boolean
  tone?: ChipTone
  onClick?: () => void
  onRemove?: () => void
  size?: 'sm' | 'md'
  className?: string
}

const TONES: Record<ChipTone, string> = {
  green: 'bg-primary-soft text-primary',
  gray: 'bg-input text-ink-secondary',
  red: 'bg-danger-soft text-danger',
  amber: 'bg-amber-soft text-amber',
}

export function Chip({
  label,
  active = false,
  tone = 'green',
  onClick,
  onRemove,
  size = 'sm',
  className,
}: ChipProps) {
  const classes = cn(
    'inline-flex items-center gap-1 rounded-full font-semibold',
    size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs',
    active ? 'bg-primary text-white' : TONES[tone],
    className,
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          classes,
          'shrink-0 transition-colors hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        )}
      >
        {label}
      </button>
    )
  }

  return (
    <span className={classes}>
      {label}
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Retirer"
          className="-mr-1 flex h-4 w-4 items-center justify-center rounded-full transition-colors hover:bg-black/10"
        >
          <X className="h-3 w-3" />
        </button>
      ) : null}
    </span>
  )
}
