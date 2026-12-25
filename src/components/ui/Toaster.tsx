import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { removeToast, type Toast } from '../../features/uiSlice'
import { cn } from './cn'

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch()

  useEffect(() => {
    const timer = window.setTimeout(() => {
      dispatch(removeToast(toast.id))
    }, 4500)
    return () => window.clearTimeout(timer)
  }, [dispatch, toast.id])

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
        ? XCircle
        : Info

  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-xl border bg-white px-3 py-2.5 text-sm shadow-lg',
        toast.type === 'success'
          ? 'border-primary/30 text-primary'
          : toast.type === 'error'
            ? 'border-danger/30 text-danger'
            : 'border-line text-ink',
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="min-w-0 flex-1 leading-snug break-words">{toast.message}</p>
      <button
        type="button"
        onClick={() => dispatch(removeToast(toast.id))}
        className="text-xs font-bold opacity-60 hover:opacity-100"
        aria-label="Fermer"
      >
        ×
      </button>
    </div>
  )
}

export function Toaster() {
  const toasts = useAppSelector((state) => state.ui.toasts)

  return (
    <div className="pointer-events-none fixed top-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem toast={toast} />
        </div>
      ))}
    </div>
  )
}
