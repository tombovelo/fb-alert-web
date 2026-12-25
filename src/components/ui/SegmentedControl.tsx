import { cn } from './cn'

export type SegmentOption<T extends string | number> = {
  key: T
  label: string
}

export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  className,
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div
      className={cn(
        'no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-input p-1',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.key === value
        return (
          <button
            key={String(option.key)}
            type="button"
            onClick={() => onChange(option.key)}
            className={cn(
              'min-w-0 flex-1 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
              active
                ? 'bg-primary text-white shadow-sm'
                : 'text-ink-secondary hover:text-ink',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
