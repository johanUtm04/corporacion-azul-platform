import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { HERO_SLIDES, getNextSlideIndex } from './heroSlides'
import './HomeHero.css'

const AUTOPLAY_INTERVAL_MS = 6000

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function HomeHero() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isPageHidden, setIsPageHidden] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches)
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    function handleVisibility() {
      setIsPageHidden(document.hidden)
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  useEffect(() => {
    if (isPaused || isPageHidden || reducedMotion || HERO_SLIDES.length <= 1) return

    const timer = window.setTimeout(() => {
      setActiveIndex((current) => getNextSlideIndex(current, HERO_SLIDES.length, 1))
    }, AUTOPLAY_INTERVAL_MS)

    return () => window.clearTimeout(timer)
  }, [activeIndex, isPaused, isPageHidden, reducedMotion])

  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <div className="home-hero-content">
        <span className="home-hero-eyebrow">
          CORPORACIÓN AZUL
        </span>

        <h1 id="home-hero-title">
          Materiales para la construcción
          <span> cerca de ti</span>
        </h1>

        <p>
          Descubre nuestras marcas, explora materiales
          para tu proyecto y encuentra soluciones
          para cada etapa de construcción.
        </p>

        <div className="home-hero-actions">
          <Link to="/productos" className="btn-primary">
            Explorar productos
            <span aria-hidden="true">↗</span>
          </Link>

          <Link to="/contacto" className="home-hero-secondary">
            Solicitar información
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      <div
        className="home-hero-visual"
        role="region"
        aria-roledescription="carrusel"
        aria-label="Fotos de Corporación Azul"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={(event) => {
          const nextTarget = event.relatedTarget as Node | null
          if (!nextTarget || !event.currentTarget.contains(nextTarget)) {
            setIsPaused(false)
          }
        }}
      >
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === activeIndex
          return (
            <img
              key={slide.src}
              src={slide.src}
              alt={isActive ? slide.alt : ''}
              aria-hidden={!isActive}
              className={`hero-slide${isActive ? ' is-active' : ''}`}
              width={960}
              height={index === 2 ? 768 : 600}
              fetchPriority={index === 0 ? 'high' : 'low'}
              decoding="async"
            />
          )
        })}

        <div className="home-hero-controls">
          <div className="home-hero-dots" role="group" aria-label="Seleccionar foto del carrusel">
            {HERO_SLIDES.map((slide, index) => {
              const isActive = index === activeIndex
              return (
                <button
                  key={slide.src}
                  type="button"
                  className="home-hero-dot-btn"
                  aria-label={`Ver foto ${index + 1}: ${slide.label}`}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => setActiveIndex(index)}
                >
                  <span
                    className={`home-hero-dot${isActive ? ' is-active' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
          </div>

          <div className="home-hero-arrows">
            <button
              type="button"
              className="home-hero-arrow-btn"
              aria-label="Foto anterior"
              onClick={() =>
                setActiveIndex((current) => getNextSlideIndex(current, HERO_SLIDES.length, -1))
              }
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              className="home-hero-arrow-btn"
              aria-label="Siguiente foto"
              onClick={() =>
                setActiveIndex((current) => getNextSlideIndex(current, HERO_SLIDES.length, 1))
              }
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
