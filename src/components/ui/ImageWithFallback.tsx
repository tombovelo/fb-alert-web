import { ImageOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from './cn'

export function ImageWithFallback({
  src,
  alt,
  className,
}: {
  src?: string | null
  alt: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-input text-ink-muted',
          className,
        )}
      >
        <ImageOff className="h-7 w-7" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn('bg-input object-cover', className)}
    />
  )
}
