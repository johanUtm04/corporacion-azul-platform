import type { ReactNode } from 'react'
import SectionEyebrow from '../ui/SectionEyebrow/SectionEyebrow'
import HeaderBlueprint from '../ui/HeaderBlueprint/HeaderBlueprint'

interface PageHeroSplitProps {
  eyebrow: string
  titleLines: readonly string[]
  description: ReactNode
  image: string
  imageAlt: string
  actions?: ReactNode
  variant?: 'standard' | 'text-above-image'
  showBlueprint?: boolean
  headingId?: string
  className?: string
}

export default function PageHeroSplit({
  eyebrow,
  titleLines,
  description,
  image,
  imageAlt,
  actions,
  variant = 'standard',
  showBlueprint = true,
  headingId,
  className = '',
}: PageHeroSplitProps) {
  return (
    <section
      className={`mkt-hero mkt-hero--${variant}${
        className ? ` ${className}` : ''
      }`}
      aria-labelledby={headingId}
    >
      {showBlueprint && <HeaderBlueprint />}

      <div className="mkt-container">
        <div className="mkt-hero-grid">
          <div className="mkt-hero-copy">
            <SectionEyebrow className="mkt-eyebrow mkt-hero-eyebrow">
              {eyebrow}
            </SectionEyebrow>

            <h1 id={headingId} className="mkt-hero-title">
              {titleLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h1>

            {variant === 'standard' && (
              <p className="mkt-hero-desc">{description}</p>
            )}

            {actions && (
              <div className="mkt-hero-actions">{actions}</div>
            )}
          </div>

          <div className="mkt-hero-side">
            {variant === 'text-above-image' && (
              <p className="mkt-hero-lead">{description}</p>
            )}

            <div className="mkt-hero-media">
              <img
                src={image}
                alt={imageAlt}
                loading="eager"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
