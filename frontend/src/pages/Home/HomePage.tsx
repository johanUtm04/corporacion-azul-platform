import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import PageHeroSplit from '../../components/marketing/PageHeroSplit'
import SectionHeading from '../../components/marketing/SectionHeading'
import NumberedFeatureStrip from '../../components/marketing/NumberedFeatureStrip'
import StatsBar from '../../components/marketing/StatsBar'
import CarouselScroller from '../../components/marketing/CarouselScroller'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'
import ContactCTA from '../../features/contact/ContactCTA'
import MexicoMapSvg from '../../features/branches/MexicoMapSvg'
import { branches } from '../../features/branches/branches'
import {
  distanceKm,
  getNearestItems,
  normalizeText,
} from '../../features/branches/branchDistance'
import { caseStudies, type CaseStudy } from '../../features/cases/casesData'
import CaseDetailModal from '../../features/cases/CaseDetailModal'
import {
  catalogSnapshotFilters,
  catalogSnapshotProducts,
} from '../../features/products/catalogSnapshot'
import './HomePage.css'

const homeBrandSlides = [
  { name: 'Sika', logo: '/images/brands/sika.svg' },
  { name: 'Cemix', logo: '/images/brands/cemix.webp' },
  { name: 'Deacero', logo: '/images/brands/deacero.svg' },
  { name: 'Cruz Azul', logo: '/images/brands/cruz-azul.webp' },
  { name: 'Castel', logo: '/images/brands/castel.webp' },
  { name: 'Rotoplas', logo: '/images/brands/rotoplas.svg' },
]

// Showcase one flagship product per allied brand (slugs match the WP catalog),
// so the carousel always looks varied like Figma instead of repeating one brand.
const homeShowcaseSlugs = [
  'cemix-impercool-5-anos-fibratado',
  'cemento-cruz-azul-cpc-30r-rs-50-kg',
  'cemix-adeblok-plus',
  'deacero-varilla-grado-60',
  'sika-1-impermeabilizante-integral',
  'rotoplas-tinaco-plus-2000',
  'crest-porcelanico-ultradelgado-xxl',
]

const homeShowcaseProducts = homeShowcaseSlugs
  .map((slug) =>
    catalogSnapshotProducts.find((item) => item.slug === slug)
  )
  .filter((item): item is NonNullable<typeof item> => Boolean(item))

const brandIdByName = new Map(
  catalogSnapshotFilters.brands.map((brand) => [brand.name, brand.id])
)

const workSteps = [
  {
    number: '01.',
    title: 'Entendemos cada necesidad',
    description: 'Identificamos la necesidad de cada proyecto.',
  },
  {
    number: '02.',
    title: 'Coordinamos las soluciones',
    description:
      'Integramos marcas, capacidades y equipo para responder.',
  },
  {
    number: '03.',
    title: 'Acompañamos cada proyecto',
    description: 'Damos seguimiento para mantener cada proceso.',
  },
]

interface Coordinates {
  lat: number
  lng: number
}

export default function HomePage() {
  const navigate = useNavigate()
  const [branchQuery, setBranchQuery] = useState('')
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [activeCase, setActiveCase] = useState<CaseStudy | null>(null)

  const previewBranches = useMemo(() => {
    if (userLocation) {
      return getNearestItems(userLocation, branches, 5)
    }

    const query = normalizeText(branchQuery.trim())
    if (!query) return []

    return branches
      .filter((branch) =>
        normalizeText(
          `${branch.name} ${branch.state} ${branch.location}`
        ).includes(query)
      )
      .slice(0, 5)
  }, [branchQuery, userLocation])

  const showBranchResults =
    userLocation !== null || branchQuery.trim().length > 0

  function handleNearbyClick() {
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
        setBranchQuery('')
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

  return (
    <div className="mkt-page home-figma-page">
      <PageHeroSplit
        eyebrow="CORPORACIÓN AZUL"
        titleLines={[
          'Soluciones',
          'que construyen',
          'más que obras',
        ]}
        description="Integramos marcas, experiencia y cobertura para impulsar proyectos en todo México"
        image="/images/hero-single.webp"
        imageAlt="Planta de Cemento Cruz Azul con unidades de distribución de Corporación Azul"
        headingId="home-hero-title"
        showBlueprint={false}
        actions={
          <>
            <Link
              to="/productos"
              className="mkt-btn mkt-btn--primary brand-arrow-host"
            >
              Explorar productos
              <BrandArrow direction="up-right" />
            </Link>
            <Link
              to="/contacto"
              className="mkt-btn mkt-btn--outline brand-arrow-host"
            >
              Solicitar información
              <BrandArrow direction="right" />
            </Link>
          </>
        }
      />

      {/* 1. MARCAS */}
      <section className="mkt-section home-brands-section" aria-labelledby="home-brands-title">
        <div className="mkt-container">
          <SectionHeading id="home-brands-title" title="Marcas" />

          <CarouselScroller label="Marcas aliadas" variant="brands">
            {homeBrandSlides.map((brand) => (
              <div key={brand.name} className="mkt-slide-brands">
                <Link
                  to="/marcas"
                  className="home-brand-slide"
                  aria-label={`Conocer más sobre la marca ${brand.name}`}
                >
                  <img
                    src={brand.logo}
                    alt={brand.name}
                    loading="lazy"
                    decoding="async"
                  />
                </Link>
              </div>
            ))}
          </CarouselScroller>

          <div className="home-section-btn-row">
            <Link to="/marcas" className="mkt-btn mkt-btn--primary">
              Todas las marcas
            </Link>
          </div>
        </div>
      </section>

      {/* 2. SOBRE NOSOTROS */}
      <section className="mkt-section mkt-section--tint" aria-labelledby="home-about-title">
        <div className="mkt-container">
          <div className="home-about-grid">
            <div className="home-about-left">
              <div className="home-about-photo">
                <img
                  src="/images/hero/team-specialists.webp"
                  alt="Equipo de trabajo de Corporación Azul y Cruz Azul"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <p className="home-about-years">
                <strong>+ 25</strong>
                <span>años de experiencia</span>
              </p>
            </div>

            <div className="home-about-right">
              <SectionHeading
                id="home-about-title"
                title="Sobre nosotros"
                align="left"
              />

              <h3 className="home-about-subtitle">
                Construimos más que proyectos
              </h3>

              <p className="home-about-text">
                Corporación Azul reúne experiencia, talento y
                soluciones para impulsar proyectos en distintas
                regiones de México. Trabajamos con una visión
                enfocada en crecimiento, colaboración y atención cercana.
              </p>

              <Link to="/nosotros" className="mkt-btn mkt-btn--primary">
                Conoce más
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SUCURSALES */}
      <section className="mkt-section home-sucursales-section" aria-labelledby="home-branches-title">
        <div className="mkt-container">
          <SectionHeading
            id="home-branches-title"
            title="Sucursales"
            subtitle="Presencia que nos mantiene cerca"
            description="Contamos con una red de sucursales en distintas regiones de México para acercar soluciones a cada proyecto."
          />

          <div className="home-branches-grid">
            <div className="home-map-col">
              <div className="home-map-card">
                <MexicoMapSvg
                  branches={branches}
                  onSelectBranch={() => navigate('/sucursales')}
                  label="Mapa de México con las sucursales de Corporación Azul. Haz clic en un punto para abrir el localizador."
                />
                <p className="home-map-caption">
                  {branches.length} sucursales a lo largo del país
                </p>
              </div>

              <div className="home-section-btn-row">
                <Link to="/sucursales" className="mkt-btn mkt-btn--primary">
                  Todas las sucursales
                </Link>
              </div>
            </div>

            <div className="home-branch-finder">
              <label htmlFor="home-branch-search" className="home-branch-input-label">
                Buscar sucursal
              </label>
              <input
                id="home-branch-search"
                type="search"
                placeholder="Buscar sucursal..."
                value={branchQuery}
                onChange={(event) => {
                  setBranchQuery(event.target.value)
                  setUserLocation(null)
                  setLocationError(null)
                }}
                className="home-branch-input"
              />

              <p className="home-branch-hint">
                {userLocation
                  ? 'Las 5 sucursales más cercanas a tu ubicación:'
                  : 'Selecciona un punto en el mapa o busca las más cercanas:'}
              </p>

              {!showBranchResults ? (
                <button
                  type="button"
                  className="home-nearby-card"
                  onClick={handleNearbyClick}
                  disabled={locating}
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2a7.5 7.5 0 0 0-7.5 7.5c0 5.3 7.5 12.5 7.5 12.5s7.5-7.2 7.5-12.5A7.5 7.5 0 0 0 12 2Zm0 10.2a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6Z" />
                  </svg>
                  <strong>
                    {locating ? 'Buscando tu ubicación...' : 'Buscar cerca de mí'}
                  </strong>
                </button>
              ) : (
                <div className="home-branch-preview-list" role="status" aria-live="polite">
                  {previewBranches.length > 0 ? (
                    <>
                      {previewBranches.map((branch) => (
                        <div key={branch.id} className="home-branch-preview-item">
                          <div>
                            <strong>{branch.name}</strong>
                            <span>{branch.location}</span>
                            {userLocation && (
                              <small>
                                A {distanceKm(userLocation, branch).toFixed(1)} km de ti
                              </small>
                            )}
                          </div>
                          <Link
                            to="/sucursales"
                            className="home-branch-map-link"
                          >
                            Ver en mapa
                          </Link>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="home-branch-reset-btn"
                        onClick={() => {
                          setBranchQuery('')
                          setUserLocation(null)
                          setLocationError(null)
                        }}
                      >
                        Limpiar búsqueda
                      </button>
                    </>
                  ) : (
                    <p className="home-branch-empty-msg">
                      No encontramos sucursales con esa búsqueda.{' '}
                      <Link to="/sucursales">Abrir localizador completo</Link>
                    </p>
                  )}
                </div>
              )}

              {locationError && (
                <p role="alert" className="home-location-error">
                  {locationError}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. CIFRAS */}
      <StatsBar />

      {/* 5. CASOS DESTACADOS */}
      <section className="mkt-section" aria-labelledby="home-cases-title">
        <div className="mkt-container">
          <SectionHeading
            id="home-cases-title"
            title="Casos destacados"
            subtitle="Soluciones presentes en cada etapa"
          />

          <CarouselScroller label="Casos destacados" variant="cases">
            {caseStudies.map((item) => (
              <div key={item.id} className="mkt-slide-cases">
                <button
                  type="button"
                  className="home-case-slide"
                  onClick={() => setActiveCase(item)}
                  aria-label={`Ver detalle de ${item.title}`}
                >
                  <span className="home-case-slide-media">
                    <img
                      src={item.image}
                      alt={item.imageAlt}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="home-case-slide-body">
                    <small>{item.sector}</small>
                    <strong>{item.title}</strong>
                  </span>
                </button>
              </div>
            ))}
          </CarouselScroller>

          <div className="home-section-btn-row">
            <Link to="/casos-de-exito" className="mkt-btn mkt-btn--primary">
              Ver más casos
            </Link>
          </div>
        </div>
      </section>

      {/* 6. CÓMO TRABAJAMOS */}
      <section className="mkt-section mkt-section--tint" aria-labelledby="home-work-title">
        <div className="mkt-container">
          <SectionHeading id="home-work-title" title="Cómo trabajamos" />

          <NumberedFeatureStrip items={workSteps} columns={3} uppercaseTitles={false} />
        </div>
      </section>

      {/* 7. PRODUCTOS */}
      <section className="mkt-section" aria-labelledby="home-products-title">
        <div className="mkt-container">
          <SectionHeading
            id="home-products-title"
            title="Productos"
            subtitle="Soluciones que acompañan cada proyecto"
            subtitleUnderlined
          />

          <CarouselScroller label="Productos destacados" variant="products">
            {homeShowcaseProducts.map((product) => {
              const brandId = product.brand
                ? brandIdByName.get(product.brand)
                : undefined

              return (
                <div key={product.id} className="mkt-slide-products">
                  <Link
                    to={brandId ? `/productos?brand=${brandId}` : '/productos'}
                    className="home-product-slide"
                  >
                    <span className="home-product-slide-media">
                      <img
                        src={`/images/products/${product.slug}.webp`}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                      />
                    </span>
                    <span className="home-product-slide-body">
                      <strong>{product.name}</strong>
                      {product.brand && <small>{product.brand}</small>}
                    </span>
                  </Link>
                </div>
              )
            })}
          </CarouselScroller>

          <div className="home-section-btn-row">
            <Link to="/productos" className="mkt-btn mkt-btn--primary">
              Ver todos los productos
            </Link>
          </div>
        </div>
      </section>

      {/* Cierre de conversión conservado (fusión) */}
      <div className="mkt-container home-contact-cta-wrap">
        <ContactCTA />
      </div>

      {activeCase && (
        <CaseDetailModal
          caseStudy={activeCase}
          onClose={() => setActiveCase(null)}
        />
      )}
    </div>
  )
}
