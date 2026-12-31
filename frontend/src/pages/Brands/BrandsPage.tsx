import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import PageHeroSplit from '../../components/marketing/PageHeroSplit'
import SectionHeading from '../../components/marketing/SectionHeading'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'
import { getProductFilters } from '../../services/api/products'
import {
  catalogSnapshotFilters,
  getLocalBrandLogo,
} from '../../features/products/catalogSnapshot'
import {
  BRAND_SPECIALTY_GROUPS,
  getAvailableBrandSpecialties,
  getBrandSpecialty,
} from '../../features/brands/brandSpecialties'
import { getBrandInitials } from '../../lib/visualPolish'
import type { ProductFilterOption } from '../../types/product'
import './BrandsPage.css'

function BrandCatalogCard({ brand }: { brand: ProductFilterOption }) {
  const localLogo = getLocalBrandLogo(brand.slug)
  const initialLogo = localLogo || brand.logo_url || null
  const [imgSrc, setImgSrc] = useState<string | null>(initialLogo)
  const [logoFailed, setLogoFailed] = useState(!initialLogo)

  function handleLogoError() {
    if (!imgSrc?.startsWith('/images/') && brand.logo_url) {
      setImgSrc(brand.logo_url)
      return
    }
    setLogoFailed(true)
  }

  return (
    <li className="brands-card-figma">
      <Link
        to={`/productos?brand=${brand.id}`}
        className="brands-card-link-figma"
      >
        <div className="brands-card-logo-wrap">
          {imgSrc && !logoFailed ? (
            <img
              src={imgSrc}
              alt={brand.name}
              className="brands-card-logo"
              loading="lazy"
              decoding="async"
              onError={handleLogoError}
            />
          ) : (
            <div className="brands-card-monogram" aria-hidden="true">
              {getBrandInitials(brand.name)}
            </div>
          )}
        </div>

        <div className="brands-card-body">
          <h2>{brand.name}</h2>
          <p className="brands-card-specialty">
            {getBrandSpecialty(brand.slug)}
          </p>
        </div>

        <span className="brands-card-action brand-arrow-host">
          Ver productos <BrandArrow direction="right" />
        </span>
      </Link>
    </li>
  )
}

export default function BrandsPage() {
  const [brands, setBrands] = useState<ProductFilterOption[]>(
    catalogSnapshotFilters.brands
  )
  const [search, setSearch] = useState('')
  const [selectedSpecialty, setSelectedSpecialty] = useState('')
  const [specialtyOpen, setSpecialtyOpen] = useState(true)

  useEffect(() => {
    const controller = new AbortController()

    getProductFilters(controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) {
          setBrands(response.brands)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setBrands(catalogSnapshotFilters.brands)
        }
      })

    return () => controller.abort()
  }, [])

  const specialtyOptions = useMemo(
    () => getAvailableBrandSpecialties(brands.map((b) => b.slug)),
    [brands]
  )

  const filteredBrands = useMemo(() => {
    const query = search.trim().toLowerCase()

    return brands.filter((brand) => {
      const matchesSpecialty =
        !selectedSpecialty ||
        getBrandSpecialty(brand.slug) === selectedSpecialty

      const matchesSearch =
        !query ||
        `${brand.name} ${getBrandSpecialty(brand.slug)}`
          .toLowerCase()
          .includes(query)

      return matchesSpecialty && matchesSearch
    })
  }, [brands, search, selectedSpecialty])

  const hasActiveFilters = Boolean(search) || Boolean(selectedSpecialty)

  function clearFilters() {
    setSearch('')
    setSelectedSpecialty('')
  }

  function handleSpecialtyCardClick(specialtyName: string) {
    setSelectedSpecialty(specialtyName)

    const target = document.getElementById('marcas-general')
    if (target) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      target.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      })
    }
  }

  return (
    <div className="mkt-page brands-figma-page">
      <PageHeroSplit
        eyebrow="MARCAS"
        titleLines={['Todas las marcas de', 'Corporación Azul']}
        description="Reunimos a los fabricantes líderes de la industria para garantizar materiales con certificación de calidad y el rendimiento que tus proyectos de construcción exigen."
        image="/images/projects/commercial-building.webp"
        imageAlt="Edificio comercial construido con materiales de marcas líderes"
        headingId="brands-title"
      />

      <section className="mkt-section" aria-labelledby="brands-specialties-title">
        <div className="mkt-container">
          <SectionHeading
            id="brands-specialties-title"
            title="Todas las marcas por especialidad"
          />

          <div className="mkt-feature2x2">
            {BRAND_SPECIALTY_GROUPS.map((group) => {
              const isActive = selectedSpecialty === group.name

              return (
                <button
                  key={group.name}
                  type="button"
                  className={`mkt-feature-card mkt-feature-card--brand${isActive ? ' is-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => handleSpecialtyCardClick(group.name)}
                >
                  <span className="mkt-feature-media">
                    <img
                      src={group.logo}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="mkt-feature-body">
                    <h3>{group.cardTitle}</h3>
                    <p>{group.cardDescription}</p>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <section
        id="marcas-general"
        className="mkt-section mkt-section--tint brands-general-section"
        aria-labelledby="brands-general-title"
      >
        <div className="mkt-container">
          <SectionHeading
            id="brands-general-title"
            title="General"
          />

          <div className="mkt-catalog-toolbar">
            <button
              type="button"
              className="mkt-clear-all"
              disabled={!hasActiveFilters}
              onClick={clearFilters}
            >
              Limpiar todo
            </button>

            <span className="mkt-toolbar-divider" aria-hidden="true" />

            <div className="mkt-search-inline">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.8-3.8" />
              </svg>
              <label htmlFor="brands-search-input" className="sr-only">
                Buscar marcas
              </label>
              <input
                id="brands-search-input"
                type="search"
                placeholder="Buscar..."
                value={search}
                maxLength={80}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          <div className="mkt-catalog-layout">
            <aside className="mkt-filter-sidebar" aria-label="Filtros de marcas">
              <div className="mkt-accordion-item">
                <button
                  type="button"
                  className="mkt-accordion-trigger"
                  aria-expanded={specialtyOpen}
                  aria-controls="brands-specialty-panel"
                  onClick={() => setSpecialtyOpen((open) => !open)}
                >
                  Especialidad
                  <span className="mkt-accordion-chevron" aria-hidden="true" />
                </button>

                {specialtyOpen && (
                  <div id="brands-specialty-panel" className="mkt-accordion-panel">
                    <label className={`mkt-filter-option${selectedSpecialty === '' ? ' mkt-filter-option--selected' : ''}`}>
                      <input
                        type="radio"
                        name="brand-specialty-filter"
                        checked={selectedSpecialty === ''}
                        onChange={() => setSelectedSpecialty('')}
                      />
                      <span>Todas las especialidades</span>
                    </label>

                    {specialtyOptions.map((specialty) => (
                      <label
                        key={specialty}
                        className={`mkt-filter-option${selectedSpecialty === specialty ? ' mkt-filter-option--selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name="brand-specialty-filter"
                          checked={selectedSpecialty === specialty}
                          onChange={() => setSelectedSpecialty(specialty)}
                        />
                        <span>{specialty}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </aside>

            <div className="products-results-col">
              <div className="mkt-catalog-results-bar">
                <p className="catalog-results" role="status">
                  {filteredBrands.length}{' '}
                  {filteredBrands.length === 1
                    ? 'marca encontrada'
                    : 'marcas encontradas'}
                </p>

                {selectedSpecialty && (
                  <div className="mkt-active-chips">
                    <button
                      type="button"
                      className="mkt-chip"
                      onClick={() => setSelectedSpecialty('')}
                      aria-label={`Quitar filtro de especialidad ${selectedSpecialty}`}
                    >
                      Especialidad: {selectedSpecialty}{' '}
                      <span aria-hidden="true">×</span>
                    </button>
                  </div>
                )}
              </div>

              {filteredBrands.length > 0 ? (
                <ul className="brands-grid-figma">
                  {filteredBrands.map((brand) => (
                    <BrandCatalogCard key={brand.id} brand={brand} />
                  ))}
                </ul>
              ) : (
                <div className="mkt-catalog-empty" role="status">
                  <h3>Sin resultados</h3>
                  <p>No encontramos marcas que coincidan con tu búsqueda.</p>
                  <button
                    type="button"
                    className="mkt-btn mkt-btn--primary"
                    onClick={clearFilters}
                  >
                    Limpiar búsqueda y filtros
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
