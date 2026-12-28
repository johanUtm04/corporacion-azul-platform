import { useEffect, useRef, useState } from 'react'
import { shouldAnimateBrandDivider } from './brandDividerMotion'
import './BrandDivider.css'

interface BrandDividerProps {
  variant?: 'seam' | 'footer'
}

function getMotionPreferences() {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const supportsIntersectionObserver =
    typeof window !== 'undefined' &&
    typeof window.IntersectionObserver === 'function'

  return shouldAnimateBrandDivider(prefersReducedMotion, supportsIntersectionObserver)
}

export default function BrandDivider({ variant = 'seam' }: BrandDividerProps) {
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
      { threshold: 0.1 }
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
      className={`brand-divider brand-divider--${variant}${armed ? ' is-armed' : ''}${visible ? ' is-visible' : ''}`}
      aria-hidden="true"
    >
      <span className="brand-divider-bar brand-divider-bar--blue" />
      <span className="brand-divider-bar brand-divider-bar--red" />
    </div>
  )
}
