import { useEffect, useRef, useState } from 'react'

interface CountUpProps {
  end: number
  start?: number
  duration?: number
  prefix?: string
  suffix?: string
}

export function CountUp({ end, start = 0, duration = 1300, prefix = '', suffix = '' }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState(start)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(end)
      return
    }

    let frame = 0
    let startedAt = 0
    const animate = (time: number) => {
      if (!startedAt) startedAt = time
      const progress = Math.min((time - startedAt) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(start + (end - start) * eased))
      if (progress < 1) frame = window.requestAnimationFrame(animate)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        frame = window.requestAnimationFrame(animate)
        observer.unobserve(element)
      },
      { threshold: 0.45 },
    )

    observer.observe(element)
    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
    }
  }, [duration, end, start])

  return (
    <span ref={ref} aria-label={`${prefix}${end}${suffix}`}>
      {prefix}{value.toLocaleString('id-ID')}{suffix}
    </span>
  )
}
