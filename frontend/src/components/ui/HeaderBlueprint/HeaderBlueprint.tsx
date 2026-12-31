import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { shouldAnimateEyebrowLine } from '../SectionEyebrow/sectionEyebrowMotion'
import './HeaderBlueprint.css'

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

export default function HeaderBlueprint() {
  const rootRef = useRef<HTMLDivElement>(null)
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
      {
        rootMargin: '0px 0px -15% 0px',
        threshold: 0.15,
      }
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
    <div
      ref={rootRef}
      className={`header-blueprint${armed ? ' is-armed' : ''}${visible ? ' is-visible' : ''}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 380 250" width="100%" height="auto" fill="none">
        {/* Outer prism / shield column contour (logo silhouette) */}
        <path
          className="blueprint-line"
          pathLength={100}
          d="M190 14 L344 96 V168 L190 244 L36 168 V96 Z"
          stroke="rgba(16, 59, 112, 0.13)"
          strokeWidth="1.2"
          style={{ '--line-delay': '0ms' } as CSSProperties}
        />

        {/* Outer blue chevron */}
        <path
          className="blueprint-line"
          pathLength={100}
          d="M86 106 L190 38 L294 106"
          stroke="rgba(16, 59, 112, 0.24)"
          strokeWidth="1.6"
          style={{ '--line-delay': '140ms' } as CSSProperties}
        />

        {/* Inner red chevron */}
        <path
          className="blueprint-line"
          pathLength={100}
          d="M110 134 L190 80 L270 134"
          stroke="rgba(201, 47, 59, 0.26)"
          strokeWidth="1.6"
          style={{ '--line-delay': '280ms' } as CSSProperties}
        />

        {/* Lower parallel blue line */}
        <path
          className="blueprint-line"
          pathLength={100}
          d="M136 160 L190 124 L244 160"
          stroke="rgba(16, 59, 112, 0.16)"
          strokeWidth="1.3"
          style={{ '--line-delay': '420ms' } as CSSProperties}
        />

        {/* Blueprint technical registration crosshairs */}
        <g className="blueprint-ticks" stroke="rgba(16, 59, 112, 0.22)" strokeWidth="1">
          <path d="M20 32h14M27 25v14" />
          <path d="M346 32h14M353 25v14" />
          <path d="M20 214h14M27 207v14" />
          <path d="M346 214h14M353 207v14" />
        </g>
      </svg>
    </div>
  )
}
