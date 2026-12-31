import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import PageHeroSplit from '../../components/marketing/PageHeroSplit'
import SectionHeading from '../../components/marketing/SectionHeading'
import NumberedFeatureStrip from '../../components/marketing/NumberedFeatureStrip'
import CtaBanner from '../../components/marketing/CtaBanner'
import BranchMap from '../../features/branches/BranchMap'
import BranchList from '../../features/branches/BranchList'
import MexicoMapSvg from '../../features/branches/MexicoMapSvg'
import {
  branches,
  type Branch,
} from '../../features/branches/branches'
import { getBranchesSummary } from '../../features/branches/branchPresentation'
import {
  BRANCH_REGIONS,
  filterBranchesByRegion,
  getRegionSummaries,
} from '../../features/branches/branchRegions'
import {
  distanceKm,
  getNearestItems,
  normalizeText,
} from '../../features/branches/branchDistance'
import './BranchesPage.css'

interface Coordinates {
  lat: number
  lng: number
}

const states = [...new Set(branches.map((branch) => branch.state))].sort(
  (a, b) => a.localeCompare(b, 'es')
)

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function scrollToLocator() {
  const target = document.getElementById('encuentra-tu-sucursal')
  if (!target) return

  target.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  })
}

const coverageBenefits = [
  {
    number: '01.',
    title: 'Cobertura regional',
    description: 'Presencia en distintas zonas del país.',
  },
  {
    number: '02.',
    title: 'Ubicación rápida',
    description: 'Encuentra la sucursal que necesitas.',
  },
  {
    number: '03.',
    title: 'Atención cercana',
    description: 'Conecta con el equipo de cada ubicación.',
  },
]

export default function BranchesPage() {
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(
    () => searchParams.get('q') ?? ''
  )
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null)
  const [selectedState, setSelectedState] = useState('')
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)
  const [hoveredBranchId, setHoveredBranchId] = useState<string | null>(null)
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [showAllBranches, setShowAllBranches] = useState(false)

  const regionSummaries = useMemo(
    () => getRegionSummaries(branches),
    []
  )

  const filteredBranches = useMemo(() => {
    const query = normalizeText(search.trim())

    const matches = filterBranchesByRegion(branches, selectedRegion).filter(
      (branch) => {
        const matchesSearch =
          normalizeText(
            `${branch.name} ${branch.state} ${branch.location}`
          ).includes(query)

        const matchesState =
          selectedState === '' || branch.state === selectedState

        return matchesSearch && matchesState
      }
    )

    if (!userLocation) return matches

    return getNearestItems(userLocation, matches, 5)
  }, [search, selectedRegion, selectedState, userLocation])

  function handleSearch(value: string) {
    setSearch(value)
    setShowAllBranches(false)
    setUserLocation(null)
    setSelectedBranch(null)
  }

  function handleSelectRegion(regionId: string | null) {
    setSelectedRegion((current) =>
      current === regionId ? null : regionId
    )
    setShowAllBranches(false)
    setUserLocation(null)
    setSelectedBranch(null)
  }

  function handleSelectState(stateValue: string) {
    setSelectedState(stateValue)
    setShowAllBranches(false)
    setUserLocation(null)
    setSelectedBranch(null)
  }

  function handleSelectBranch(branch: Branch) {
    setSelectedBranch(branch)

    if (typeof window !== 'undefined' && window.innerWidth <= 900) {
      const mapElement = document.querySelector('.branch-map-wrapper')
      mapElement?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      })
    }
  }

  function handleNearbySearch() {
    if (!navigator.geolocation) {
      setLocationError('Tu navegador no admite geolocalización.')
      return
    }

    setLocating(true)
    setLocationError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })
        setSearch('')
        setSelectedState('')
        setSelectedRegion(null)
        setSelectedBranch(null)
        setLocating(false)
      },
      (error) => {
        setLocating(false)
        setLocationError(
          error.code === 1
            ? 'Necesitamos tu permiso para consultar tu ubicación.'
            : 'No pudimos obtener tu ubicación. Intenta nuevamente.'
        )
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    )
  }

  function handleCoverageCardClick(regionId: string) {
    setSelectedRegion(regionId)
    setUserLocation(null)
    setSearch('')
    setSelectedState('')
    setSelectedBranch(null)
    scrollToLocator()
  }

  function handleClearAll() {
    setSearch('')
    setSelectedRegion(null)
    setSelectedState('')
    setUserLocation(null)
    setSelectedBranch(null)
  }

  const selectedRegionLabel = selectedRegion
    ? BRANCH_REGIONS.find((r) => r.id === selectedRegion)?.label ?? null
    : null

  const summaryText = selectedRegionLabel && !userLocation
    ? `${filteredBranches.length} ${
        filteredBranches.length === 1
          ? 'sucursal encontrada'
          : 'sucursales encontradas'
      } en la región ${selectedRegionLabel}`
    : getBranchesSummary({
        filteredCount: filteredBranches.length,
        totalCount: branches.length,
        stateCount: states.length,
        selectedState,
        hasSearch: search.trim() !== '',
        userLocationActive: userLocation !== null,
      })

  const hasFiltersActive =
    Boolean(search) ||
    selectedRegion !== null ||
    Boolean(selectedState) ||
    userLocation !== null

  return (
    <div className="mkt-page branches-figma-page">
      <PageHeroSplit
        eyebrow="SUCURSALES"
        titleLines={[
          'Encuentra el punto',
          'más cercano de tu',
          'proyecto',
        ]}
        description="Contamos con una red de sucursales en distintas regiones de México para acercar materiales, asesoría y atención directa a cada proyecto."
        image="/images/hero/distribution-plant.webp"
        imageAlt="Centro de distribución con unidades de materiales"
        headingId="branches-title"
        actions={
          <a
            href="#encuentra-tu-sucursal"
            className="mkt-btn mkt-btn--primary"
            onClick={(event) => {
              event.preventDefault()
              scrollToLocator()
            }}
          >
            Buscar sucursal
          </a>
        }
      />

      <section className="mkt-section branches-benefits-section" aria-label="Beneficios de nuestra red">
        <div className="mkt-container">
          <NumberedFeatureStrip items={coverageBenefits} columns={3} />
        </div>
      </section>

      <section
        id="encuentra-tu-sucursal"
        className="mkt-section mkt-section--tint branches-locator-section"
        aria-labelledby="branches-locator-title"
      >
        <div className="mkt-container">
          <SectionHeading
            id="branches-locator-title"
            title="Encuentra tu sucursal"
            subtitle="Presencia que nos mantiene cerca"
            subtitleUnderlined
            align="left"
          />

          <div className="branches-locator-top">
            <div className="branches-map-col">
              <BranchMap
                branches={filteredBranches}
                selectedBranch={selectedBranch}
                userLocation={userLocation}
                hoveredBranchId={hoveredBranchId}
                onSelect={handleSelectBranch}
                onHoverBranch={setHoveredBranchId}
              />
            </div>

            <div className="branches-controls-col">
              <div className="branches-side-search">
                <label htmlFor="branch-inline-search" className="sr-only">
                  Buscar sucursal por nombre o ciudad
                </label>
                <input
                  id="branch-inline-search"
                  type="search"
                  value={search}
                  placeholder="Buscar sucursal..."
                  onChange={(event) => handleSearch(event.target.value)}
                />
              </div>

              <div className="branches-region-box">
                <p className="branches-region-title">Filtrar por región</p>

                <div className="branches-region-options" role="group" aria-label="Regiones de sucursales">
                  {regionSummaries.map((region) => {
                    const isActive = selectedRegion === region.id

                    return (
                      <button
                        key={region.id}
                        type="button"
                        className={`branches-region-row${isActive ? ' is-active' : ''}`}
                        aria-pressed={isActive}
                        onClick={() => handleSelectRegion(region.id)}
                      >
                        <span>{region.label}</span>
                        <small>
                          {region.count}{' '}
                          {region.count === 1 ? 'sucursal' : 'sucursales'}
                        </small>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="branches-state-select-row">
                <label htmlFor="branch-state">Filtrar por estado</label>
                <select
                  id="branch-state"
                  value={selectedState}
                  onChange={(event) => handleSelectState(event.target.value)}
                >
                  <option value="">Todos los estados</option>
                  {states.map((state) => (
                    <option key={state} value={state}>
                      {state === 'Edomex'
                        ? 'Edo. de México'
                        : state === 'Queretaro'
                          ? 'Querétaro'
                          : state === 'Michoacan'
                            ? 'Michoacán'
                            : state}
                    </option>
                  ))}
                </select>
              </div>

              <div className="branches-nearby-actions">
                <button
                  type="button"
                  className="branches-nearby-btn"
                  onClick={handleNearbySearch}
                  disabled={locating}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                    <circle cx="12" cy="12" r="8" />
                  </svg>
                  <span>
                    {locating ? 'Obteniendo ubicación...' : 'Buscar cerca de mí'}
                  </span>
                </button>

                {hasFiltersActive && (
                  <button
                    type="button"
                    className="branches-clear-btn"
                    onClick={handleClearAll}
                  >
                    Mostrar todas
                  </button>
                )}
              </div>
            </div>
          </div>

          {locationError && (
            <p role="alert" className="branch-location-error">
              {locationError}
            </p>
          )}

          <p role="status" className="branch-status">
            {summaryText}
          </p>

          <div
            className={`branches-list-wrap${
              showAllBranches || userLocation
                ? ' branches-expanded'
                : ''
            }`}
          >
            <BranchList
              branches={filteredBranches}
              onSelect={handleSelectBranch}
              selectedBranchId={selectedBranch?.id ?? null}
              onHoverBranch={setHoveredBranchId}
              getDistanceKm={
                userLocation
                  ? (branch: Branch) => distanceKm(userLocation, branch)
                  : undefined
              }
            />

            {!userLocation && filteredBranches.length > 6 && (
              <div className="mkt-btn-row-center branches-more-btn-row">
                <button
                  type="button"
                  className="mkt-btn mkt-btn--outline"
                  aria-expanded={showAllBranches}
                  onClick={() => setShowAllBranches((current) => !current)}
                >
                  {showAllBranches
                    ? 'Ver menos sucursales'
                    : `Ver todas (${filteredBranches.length} sucursales)`}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mkt-section branches-coverage-section" aria-labelledby="coverage-title">
        <div className="mkt-container">
          <SectionHeading id="coverage-title" title="Nuestra cobertura" />

          <div className="branches-coverage-grid">
            {regionSummaries.map((region) => {
              const isActive = selectedRegion === region.id

              return (
                <article
                  key={region.id}
                  className={`branch-coverage-card${isActive ? ' is-active' : ''}`}
                >
                  <div className="branch-coverage-map">
                    <MexicoMapSvg
                      highlightedMapKeys={region.mapKeys}
                      tone="silhouette"
                      showBranchDots={false}
                      label={`Mapa de la región ${region.label}`}
                    />
                  </div>

                  <div className="branch-coverage-info">
                    <h3>{region.label}</h3>
                    <p>
                      {region.count}{' '}
                      {region.count === 1 ? 'sucursal' : 'sucursales'}
                    </p>
                  </div>

                  <button
                    type="button"
                    className={`mkt-btn mkt-btn--small ${
                      isActive ? 'mkt-btn--primary' : 'mkt-btn--outline'
                    }`}
                    onClick={() => handleCoverageCardClick(region.id)}
                  >
                    Ver sucursales
                  </button>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <CtaBanner
        title="¿No encuentras la sucursal que necesitas?"
        description="Nuestro equipo puede orientarte para encontrar la mejor opción."
        buttonLabel="Contáctanos"
        to="/contacto"
      />
    </div>
  )
}
