import { useEffect, useRef, useState } from 'react'
import { cn } from './cn'

type MarqueeTextProps = {
  text: string
  className?: string
  containerClassName?: string
  active?: boolean
  as?: 'div' | 'h3' | 'p' | 'span'
}

export function MarqueeText({
  text,
  className,
  containerClassName,
  active = true,
  as: Component = 'div',
}: MarqueeTextProps) {
  const containerRef = useRef<HTMLElement | null>(null)
  const textRef = useRef<HTMLSpanElement | null>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [contentWidth, setContentWidth] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    const textEl = textRef.current
    if (!container || !textEl) return

    const measure = () => {
      const cw = container.clientWidth
      const sw = textEl.scrollWidth
      setContainerWidth((prev) => (Math.abs(prev - cw) < 2 ? prev : cw))
      setContentWidth((prev) => (Math.abs(prev - sw) < 2 ? prev : sw))
    }

    measure()

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    observer.observe(textEl)
    return () => observer.disconnect()
  }, [text])

  useEffect(() => {
    const textEl = textRef.current
    if (!textEl) return

    if (!active || containerWidth <= 0 || contentWidth <= containerWidth) {
      textEl.style.transform = 'translate3d(0px, 0, 0)'
      return
    }

    const maxX = contentWidth - containerWidth + 16
    const forward = Math.max(2000, Math.round(maxX * 25))
    const backward = 600
    let cancelled = false
    let raf = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let startTime = 0
    let phase: 'forward' | 'backward' = 'forward'

    const setX = (x: number) => {
      if (!cancelled && textRef.current) {
        textRef.current.style.transform = `translate3d(${-x}px, 0, 0)`
      }
    }

    const animate = (now: number) => {
      if (cancelled) return
      if (startTime === 0) startTime = now
      const duration = phase === 'forward' ? forward : backward
      const t = Math.min(1, (now - startTime) / duration)
      const x = phase === 'forward' ? maxX * t : maxX * (1 - t)
      setX(x)
      if (t < 1) {
        raf = requestAnimationFrame(animate)
        return
      }
      startTime = 0
      if (phase === 'forward') {
        phase = 'backward'
        timer = setTimeout(() => {
          if (!cancelled) raf = requestAnimationFrame(animate)
        }, 800)
      } else {
        phase = 'forward'
        timer = setTimeout(() => {
          if (!cancelled) raf = requestAnimationFrame(animate)
        }, 1000)
      }
    }

    timer = setTimeout(() => {
      if (!cancelled) raf = requestAnimationFrame(animate)
    }, 1000)

    return () => {
      cancelled = true
      if (timer !== undefined) clearTimeout(timer)
      cancelAnimationFrame(raf)
      if (textRef.current) {
        textRef.current.style.transform = 'translate3d(0px, 0, 0)'
      }
    }
  }, [active, containerWidth, contentWidth, text])

  const setContainerRef = (node: HTMLElement | null) => {
    containerRef.current = node
  }

  return (
    <Component
      ref={setContainerRef as never}
      title={text}
      className={cn('min-w-0 flex-1 overflow-hidden', containerClassName)}
    >
      <span
        ref={textRef}
        className={cn(
          'inline-block whitespace-nowrap will-change-transform',
          className,
        )}
      >
        {text}
      </span>
    </Component>
  )
}
