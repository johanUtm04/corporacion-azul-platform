import { useEffect, useRef } from 'react'
import type { Branch } from './branches'
import { getScrollBehavior, getStateDisplayName } from './branchPresentation'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'

interface BranchListProps {
  branches: Branch[]
  onSelect: (branch: Branch) => void
  getDistanceKm?: (branch: Branch) => number
  selectedBranchId?: string | null
  onHoverBranch?: (branchId: string | null) => void
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function BranchList({
  branches,
  onSelect,
  getDistanceKm,
  selectedBranchId = null,
  onHoverBranch,
}: BranchListProps) {
  const listRef = useRef<HTMLDivElement>(null)

  // Keep selected card visible inside its own scroll container (e.g. when chosen on map)
  useEffect(() => {
    if (!selectedBranchId || !listRef.current) return

    const card = listRef.current.querySelector<HTMLElement>(
      `[data-branch-id="${selectedBranchId}"]`
    )
    card?.scrollIntoView({
      behavior: getScrollBehavior(prefersReducedMotion()),
      block: 'nearest',
      inline: 'nearest',
    })
  }, [selectedBranchId])

  const listKey = branches.map((branch) => branch.id).join(',')

  return (
    <section
      className="branch-list-panel"
      aria-labelledby="branch-list-heading"
    >
      <div className="branch-list-header">
        <h2 id="branch-list-heading">Sucursales disponibles</h2>
        <span className="branch-list-count" aria-label={`${branches.length} sucursales`}>
          {branches.length}
        </span>
      </div>

      {branches.length === 0 ? (
        <p className="branch-list-empty">
          No encontramos sucursales con esos filtros. Prueba con otro nombre o estado.
        </p>
      ) : (
        <div className="branch-list" ref={listRef}>
          <div className="branch-list-items" key={listKey}>
            {branches.map((branch) => {
              const isSelected = selectedBranchId === branch.id

              return (
                <article
                  key={branch.id}
                  data-branch-id={branch.id}
                  className={`branch-card${isSelected ? ' is-selected' : ''}`}
                  onClick={() => onSelect(branch)}
                  onMouseEnter={() => onHoverBranch?.(branch.id)}
                  onMouseLeave={() => onHoverBranch?.(null)}
                >
                  <div className="branch-card-top">
                    <h3>{branch.name}</h3>
                    <span className="branch-card-state">
                      {getStateDisplayName(branch.state)}
                    </span>
                  </div>

                  <div className="branch-card-location-wrap">
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <p className="branch-card-location">{branch.location}</p>
                  </div>

                  {getDistanceKm && (
                    <p className="branch-card-distance">
                      A {getDistanceKm(branch).toFixed(1)} km de ti
                    </p>
                  )}

                  <div className="branch-list-actions">
                    <button
                      type="button"
                      className={`branch-map-btn${isSelected ? ' is-active' : ''}`}
                      aria-pressed={isSelected}
                      aria-label={`Ver ${branch.name} en el mapa`}
                      onClick={(event) => {
                        event.stopPropagation()
                        onSelect(branch)
                      }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                        <line x1="9" x2="9" y1="3" y2="18" />
                        <line x1="15" x2="15" y1="6" y2="21" />
                      </svg>
                      <span>Ver en mapa</span>
                    </button>

                    <a
                      className="branch-directions-link"
                      href={`https://www.google.com/maps/dir/?api=1&destination=${branch.lat},${branch.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Cómo llegar a ${branch.name} en Google Maps (se abre en pestaña nueva)`}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <span>Cómo llegar</span>
                      <BrandArrow direction="up-right" />
                    </a>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
