import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from './cn'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  hint?: string
  error?: string
  leadingIcon?: ReactNode
  trailing?: ReactNode
  containerClassName?: string
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    {
      label,
      hint,
      error,
      leadingIcon,
      trailing,
      id,
      className,
      containerClassName,
      ...props
    },
    ref,
  ) {
    const generatedId = useId()
    const inputId = id ?? generatedId

    return (
      <div className={cn('flex w-full flex-col gap-1.5', containerClassName)}>
        {label ? (
          <label
            htmlFor={inputId}
            className="text-sm font-semibold text-ink"
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          {leadingIcon ? (
            <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 items-center text-ink-muted">
              {leadingIcon}
            </span>
          ) : null}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'h-11 w-full rounded-xl border bg-input px-3 text-sm text-ink placeholder:text-ink-muted transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15',
              leadingIcon ? 'pl-10' : undefined,
              trailing ? 'pr-10' : undefined,
              error
                ? 'border-danger focus:border-danger focus:ring-danger/15'
                : 'border-line focus:border-primary',
              className,
            )}
            {...props}
          />
          {trailing ? (
            <span className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center">
              {trailing}
            </span>
          ) : null}
        </div>
        {error ? (
          <p className="text-xs text-danger">{error}</p>
        ) : hint ? (
          <p className="text-xs text-ink-secondary">{hint}</p>
        ) : null}
      </div>
    )
  },
)
