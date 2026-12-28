import { useEffect, useState } from 'react'
import SectionLoader from '../../components/ui/SectionLoader/SectionLoader'
import { getProductFilters } from '../../services/api/products'
import type { ProductFilterOption } from '../../types/product'
import { Link } from 'react-router'
import SectionEyebrow from '../../components/ui/SectionEyebrow/SectionEyebrow'
import HeaderBlueprint from '../../components/ui/HeaderBlueprint/HeaderBlueprint'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'
import { getBrandInitials } from '../../lib/visualPolish'
import './BrandsPage.css'

function BrandCatalogCard({ brand }: { brand: ProductFilterOption }) {
  const [logoFailed, setLogoFailed] = useState(false)
  const showLogo = Boolean(brand.logo_url) && !logoFailed

  return (
    <li className="brands-card">
      <Link
        to={`/productos?brand=${brand.id}`}
        className="brands-card-link brand-arrow-host"
      >
        <div className="brands-card-logo-wrap">
          {showLogo ? (
            <img
              src={brand.logo_url ?? undefined}
              alt=""
              className="brands-card-logo"
              loading="lazy"
              decoding="async"
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <div className="brands-card-monogram" aria-hidden="true">
              {getBrandInitials(brand.name)}
            </div>
          )}
        </div>

        <h2>{brand.name}</h2>

        <span className="brands-card-action">
          Ver productos <BrandArrow direction="right" />
        </span>
      </Link>
    </li>
  )
}

export default function BrandsPage() {
  const [brands, setBrands] = useState<ProductFilterOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)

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
          setError('No pudimos cargar las marcas.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [retryKey])

  function handleRetry() {
    setLoading(true)
    setError(null)
    setRetryKey((current) => current + 1)
  }

  return (
    <section
      className="catalog-page brands-catalog-page"
      aria-labelledby="brands-title"
    >
      <HeaderBlueprint />
      <SectionEyebrow className="catalog-eyebrow">
        NUESTROS ALIADOS
      </SectionEyebrow>

      <h1 id="brands-title">Nuestras marcas</h1>

      <p className="catalog-description">
        Conoce las marcas que forman parte de nuestra
        oferta de materiales y soluciones para construcción.
      </p>

      {loading && (
        <SectionLoader section="brands" />
      )}

      {error && (
        <div role="alert">
          <p>{error}</p>

          <button
            type="button"
            className="btn-primary"
            onClick={handleRetry}
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && brands.length === 0 && (
        <p>No hay marcas disponibles por el momento.</p>
      )}

      {!loading && !error && brands.length > 0 && (
        <ul className="brands-grid">
          {brands.map((brand) => (
            <BrandCatalogCard key={brand.id} brand={brand} />
          ))}
        </ul>
      )}
    </section>
  )
}