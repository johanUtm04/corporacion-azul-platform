import { useEffect, useRef, useState, type ReactNode } from 'react'
import { shouldAnimateEyebrowLine } from './sectionEyebrowMotion'
import './SectionEyebrow.css'

interface SectionEyebrowProps {
  children: ReactNode
  className?: string
}

function getMotionPreferences() {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const supportsIntersectionObserver =
    typeof window !== 'undefined' &&
    typeof window.IntersectionObserver === 'function'

  return shouldAnimateEyebrowLine(prefersReducedMotion, supportsIntersectionObserver)
}

export default function SectionEyebrow({ children, className = '' }: SectionEyebrowProps) {
  const rootRef = useRef<HTMLSpanElement>(null)
  const [armed] = useState(getMotionPreferences)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = rootRef.current
    if (!node || !armed) return

    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null

    if (media?.matches) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.4 }
    )

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setVisible(true)
        observer.disconnect()
      }
    }

    media?.addEventListener('change', handleMotionChange)
    observer.observe(node)

    return () => {
      media?.removeEventListener('change', handleMotionChange)
      observer.disconnect()
    }
  }, [armed])

  return (
    <span
      ref={rootRef}
      className={`section-eyebrow${className ? ` ${className}` : ''}${armed ? ' is-armed' : ''}${visible ? ' is-visible' : ''}`}
    >
      <span className="section-eyebrow-text">{children}</span>
      <span className="section-eyebrow-line" aria-hidden="true" />
    </span>
  )
}
