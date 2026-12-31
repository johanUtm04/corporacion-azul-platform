import type { ReactNode } from 'react'
import { Link } from 'react-router'
import BrandArrow from '../ui/BrandArrow/BrandArrow'

interface CtaBannerProps {
  title?: string
  description: string
  buttonLabel: string
  to?: string
  onButtonClick?: () => void
  media?: ReactNode
  className?: string
}

export default function CtaBanner({
  title,
  description,
  buttonLabel,
  to,
  onButtonClick,
  media,
  className = '',
}: CtaBannerProps) {
  const buttonContent = (
    <>
      {buttonLabel}
      <BrandArrow direction="right" />
    </>
  )

  return (
    <section
      className={`mkt-section mkt-cta-section${
        className ? ` ${className}` : ''
      }`}
    >
      <div className="mkt-container">
        <div
          className={`mkt-cta-banner${
            media ? ' mkt-cta-banner--with-media' : ''
          }`}
        >
          <div className="mkt-cta-copy">
            {title && <h2 className="mkt-cta-title">{title}</h2>}
            <p className="mkt-cta-desc">{description}</p>
          </div>

          {media && <div className="mkt-cta-media">{media}</div>}

          <div className="mkt-cta-action">
            {to ? (
              <Link
                to={to}
                className="mkt-btn mkt-btn--primary brand-arrow-host"
              >
                {buttonContent}
              </Link>
            ) : (
              <button
                type="button"
                className="mkt-btn mkt-btn--primary brand-arrow-host"
                onClick={onButtonClick}
              >
                {buttonContent}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
