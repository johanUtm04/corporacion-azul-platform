import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'
import { catalogSnapshotFilters } from '../products/catalogSnapshot'
import type { CaseStudy } from './casesData'
import './CaseDetailModal.css'

interface CaseDetailModalProps {
  caseStudy: CaseStudy
  onClose: () => void
}

export default function CaseDetailModal({
  caseStudy,
  onClose,
}: CaseDetailModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const previousActive =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null

    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      previousActive?.focus()
    }
  }, [onClose])

  const categories = caseStudy.categoryIds
    .map((id) => catalogSnapshotFilters.categories.find((c) => c.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  return (
    <div className="case-modal-backdrop" onClick={onClose}>
      <div
        className="case-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="case-modal-topbar">
          <span className="case-modal-sector">{caseStudy.sector}</span>
          <button
            ref={closeRef}
            type="button"
            className="case-modal-close"
            aria-label="Cerrar detalle del caso"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="case-modal-scroll">
          <img
            src={caseStudy.image}
            alt={caseStudy.imageAlt}
            className="case-modal-image"
          />

          <div className="case-modal-body">
            <h2 id="case-modal-title">{caseStudy.title}</h2>

            <div className="case-modal-block">
              <h3>Reto</h3>
              <p>{caseStudy.reto}</p>
            </div>

            <div className="case-modal-block">
              <h3>Solución</h3>
              <p>{caseStudy.solucion}</p>
            </div>

            {categories.length > 0 && (
              <div className="case-modal-materials">
                <h3>Materiales relacionados</h3>
                <div className="case-modal-links">
                  {categories.map((category) => (
                    <Link
                      key={category.id}
                      to={`/productos?category=${category.id}`}
                      className="case-modal-cat-link"
                      onClick={onClose}
                    >
                      {category.name}
                      <BrandArrow direction="right" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="case-modal-actions">
              <Link
                to="/contacto"
                className="mkt-btn mkt-btn--primary"
                onClick={onClose}
              >
                Solicitar información
                <BrandArrow direction="right" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
