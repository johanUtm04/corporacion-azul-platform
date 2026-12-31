import { useEffect, useRef, useState, type ReactNode } from 'react'

interface CarouselScrollerProps {
  children: ReactNode
  label: string
  variant: 'brands' | 'cases' | 'products'
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function CarouselScroller({
  children,
  label,
  variant,
}: CarouselScrollerProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)

  function updateButtons() {
    const track = trackRef.current
    if (!track) return

    setCanPrev(track.scrollLeft > 4)
    setCanNext(
      track.scrollLeft + track.clientWidth < track.scrollWidth - 4
    )
  }

  useEffect(() => {
    updateButtons()
    window.addEventListener('resize', updateButtons)
    return () =>
      window.removeEventListener('resize', updateButtons)
  }, [children])

  function scrollByDirection(direction: -1 | 1) {
    const track = trackRef.current
    if (!track) return

    track.scrollBy({
      left: direction * track.clientWidth * 0.8,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  }

  return (
    <div className={`mkt-carousel mkt-carousel--${variant}`}>
      <button
        type="button"
        className="mkt-carousel-arrow mkt-carousel-arrow--prev"
        aria-label={`Ver elementos anteriores en ${label}`}
        disabled={!canPrev}
        onClick={() => scrollByDirection(-1)}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m14 6-6 6 6 6" />
        </svg>
      </button>

      <div
        ref={trackRef}
        className="mkt-carousel-track"
        onScroll={updateButtons}
        tabIndex={0}
        role="region"
        aria-label={label}
      >
        {children}
      </div>

      <button
        type="button"
        className="mkt-carousel-arrow mkt-carousel-arrow--next"
        aria-label={`Ver más elementos en ${label}`}
        disabled={!canNext}
        onClick={() => scrollByDirection(1)}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m10 6 6 6-6 6" />
        </svg>
      </button>
    </div>
  )
}
