import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import PageHeroSplit from '../../components/marketing/PageHeroSplit'
import SectionHeading from '../../components/marketing/SectionHeading'
import ProductGrid from '../../features/products/ProductGrid'
import ProductPagination from '../../features/products/ProductPagination'
import CatalogSidebarFilters from '../../features/products/CatalogSidebarFilters'
import {
  getProducts,
  getProductFilters,
} from '../../services/api/products'
import {
  catalogSnapshotFilters,
  queryCatalogSnapshot,
} from '../../features/products/catalogSnapshot'
import type {
  ProductListResponse,
  ProductFiltersResponse,
} from '../../types/product'
import './ProductsPage.css'

interface CategoryFeature {
  title: string
  description: string
  image: string
  categoryId: number
}

// Maps Figma's 4 commercial families to real WordPress category terms.
const categoryFeatures: readonly CategoryFeature[] = [
  {
    title: 'Obra Negra y Estructural',
    description:
      'Productos base para la cimentación y levantamiento de estructuras',
    image: '/images/products/cemento-cruz-azul-cpc-30r-rs-50-kg.webp',
    categoryId: 10, // Cementos y Morteros
  },
  {
    title: 'Acabados y Baños',
    description:
      'Materiales diseñados para el revestimiento, decoración y diseño de interiores',
    image: '/images/products/cemix-adeblok-plus.webp',
    categoryId: 15, // Estucos y Recubrimientos
  },
  {
    title: 'Instalaciones y Químicos',
    description:
      'Soluciones técnicas indispensables para proteger y complementar cualquier edificación',
    image: '/images/products/cemix-impercool-5-anos-fibratado.webp',
    categoryId: 14, // Impermeabilizantes y Selladores
  },
  {
    title: 'Ferretería y Herramientas',
    description:
      'Herramientas manuales y eléctricas: rotomartillos, esmeriladoras, taladros y accesorios para albañilería.',
    image: '/images/products/deacero-malla-soldada.webp',
    categoryId: 11, // Aceros y Refuerzos
  },
]

function scrollToCatalog() {
  const target = document.getElementById('catalogo-general')
  if (!target) return

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  target.scrollIntoView({
    behavior: reduced ? 'auto' : 'smooth',
    block: 'start',
  })
}

function buildLocalCatalog(options: {
  brandId: number | null
  categoryId: number | null
  search: string
  page: number
}): ProductListResponse {
  const local = queryCatalogSnapshot({
    brandId: options.brandId,
    categoryId: options.categoryId,
    search: options.search,
    page: options.page,
    perPage: 12,
  })

  return {
    data: local.products,
    pagination: {
      page: local.page,
      per_page: 12,
      total: local.total,
      total_pages: local.totalPages,
    },
  }
}

export default function ProductsPage() {
  const [filterOptions, setFilterOptions] =
    useState<ProductFiltersResponse>(catalogSnapshotFilters)

  const [liveCatalog, setLiveCatalog] = useState<{
    key: string
    data: ProductListResponse
  } | null>(null)

  const [search, setSearch] = useState('')
  const [searchDraft, setSearchDraft] = useState('')
  const [page, setPage] = useState(1)
  const [searchParams, setSearchParams] = useSearchParams()

  const brandParam = Number(searchParams.get('brand'))
  const categoryParam = Number(searchParams.get('category'))

  const selectedBrand =
    Number.isSafeInteger(brandParam) && brandParam > 0
      ? brandParam
      : null

  const selectedCategory =
    Number.isSafeInteger(categoryParam) && categoryParam > 0
      ? categoryParam
      : null

  const requestKey = `${page}|${search}|${selectedBrand ?? ''}|${selectedCategory ?? ''}`

  // Derived state: render instant local catalog immediately and swap to live WP data
  // only when the response matches the current filter/page signature.
  const catalog =
    liveCatalog && liveCatalog.key === requestKey
      ? liveCatalog.data
      : buildLocalCatalog({
          brandId: selectedBrand,
          categoryId: selectedCategory,
          search,
          page,
        })

  const isRefreshing = liveCatalog?.key !== requestKey

  // Live filter terms from WP; snapshot keeps filters visible during outages/previews.
  useEffect(() => {
    const controller = new AbortController()

    getProductFilters(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setFilterOptions(result)
        }
      })
      .catch(() => {
        // Snapshot filter options remain active.
      })

    return () => controller.abort()
  }, [])

  // Debounced live search while typing.
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const trimmed = searchDraft.trim()
      if (trimmed !== search) {
        setPage(1)
        setSearch(trimmed)
      }
    }, 350)

    return () => window.clearTimeout(timeout)
  }, [searchDraft, search])

  // Fetch live catalog in the background (stale-while-revalidate).
  useEffect(() => {
    const controller = new AbortController()
    const keyAtRequest = requestKey

    getProducts(
      {
        page,
        per_page: 12,
        search: search || undefined,
        brand: selectedBrand ?? undefined,
        category: selectedCategory ?? undefined,
      },
      controller.signal
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setLiveCatalog({ key: keyAtRequest, data: result })
        }
      })
      .catch(() => {
        // Keep local snapshot catalog rendered for instant UX on CORS-limited previews.
      })

    return () => controller.abort()
  }, [page, search, selectedBrand, selectedCategory, requestKey])

  function updateParamFilter(key: 'brand' | 'category', id: number | null) {
    setPage(1)

    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (id === null) next.delete(key)
        else next.set(key, String(id))
        return next
      },
      { replace: false }
    )
  }

  function handleClearFilters() {
    setSearchDraft('')
    setSearch('')
    setPage(1)
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('brand')
        next.delete('category')
        return next
      }
    )
  }

  function handleCategoryCardSelect(categoryId: number) {
    updateParamFilter('category', categoryId)
    scrollToCatalog()
  }

  function handlePageChange(nextPage: number) {
    if (nextPage === page) return
    setPage(nextPage)
  }

  const hasActiveFilters =
    Boolean(search) ||
    selectedBrand !== null ||
    selectedCategory !== null

  const brands = filterOptions.brands
  const categories = filterOptions.categories

  const activeChips: { key: string; label: string; clear: () => void }[] = []

  if (selectedCategory !== null) {
    const found = categories.find((c) => c.id === selectedCategory)
    activeChips.push({
      key: 'category',
      label: found ? `Categoría: ${found.name}` : 'Categoría',
      clear: () => updateParamFilter('category', null),
    })
  }

  if (selectedBrand !== null) {
    const found = brands.find((b) => b.id === selectedBrand)
    activeChips.push({
      key: 'brand',
      label: found ? `Marca: ${found.name}` : 'Marca',
      clear: () => updateParamFilter('brand', null),
    })
  }

  if (search) {
    activeChips.push({
      key: 'search',
      label: `Búsqueda: "${search}"`,
      clear: () => {
        setSearchDraft('')
        setSearch('')
        setPage(1)
      },
    })
  }

  return (
    <div className="mkt-page products-figma-page">
      <PageHeroSplit
        eyebrow="PRODUCTOS"
        titleLines={[
          'Todos los',
          'productos de',
          'Corporación Azul',
        ]}
        description="Ofrecemos un catálogo integral de materiales de alta resistencia y soluciones técnicas, diseñados para garantizar la solidez y el éxito en cada etapa de tu obra."
        image="/images/projects/steel-structure.webp"
        imageAlt="Estructura de acero y concreto durante la construcción"
        headingId="products-page-title"
        actions={
          <a
            href="#catalogo-general"
            className="mkt-btn mkt-btn--primary"
            onClick={(event) => {
              event.preventDefault()
              scrollToCatalog()
            }}
          >
            Ver catálogo
          </a>
        }
      />

      <section className="mkt-section" aria-labelledby="products-by-category-title">
        <div className="mkt-container">
          <SectionHeading
            id="products-by-category-title"
            title="Todos los productos por categoría"
          />

          <div className="mkt-feature2x2">
            {categoryFeatures.map((item) => {
              const isActive = selectedCategory === item.categoryId

              return (
                <button
                  key={item.title}
                  type="button"
                  className={`mkt-feature-card${isActive ? ' is-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => handleCategoryCardSelect(item.categoryId)}
                >
                  <span className="mkt-feature-media">
                    <img
                      src={item.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="mkt-feature-body">
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <section
        id="catalogo-general"
        className="mkt-section mkt-section--tint products-general-section"
        aria-labelledby="products-general-title"
      >
        <div className="mkt-container">
          <SectionHeading
            id="products-general-title"
            title="General"
          />

          <div className="mkt-catalog-toolbar">
            <button
              type="button"
              className="mkt-clear-all"
              disabled={!hasActiveFilters}
              onClick={handleClearFilters}
            >
              Limpiar todo
            </button>

            <span className="mkt-toolbar-divider" aria-hidden="true" />

            <form
              className="mkt-search-inline"
              role="search"
              onSubmit={(event) => {
                event.preventDefault()
                const trimmed = searchDraft.trim()
                setPage(1)
                setSearch(trimmed)
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.8-3.8" />
              </svg>
              <label htmlFor="catalog-search-input" className="sr-only">
                Buscar productos
              </label>
              <input
                id="catalog-search-input"
                type="search"
                placeholder="Buscar..."
                value={searchDraft}
                maxLength={100}
                onChange={(event) => setSearchDraft(event.target.value)}
              />
            </form>
          </div>

          <div className="mkt-catalog-layout">
            <CatalogSidebarFilters
              brands={brands}
              categories={categories}
              selectedBrand={selectedBrand}
              selectedCategory={selectedCategory}
              onBrandChange={(id) => updateParamFilter('brand', id)}
              onCategoryChange={(id) => updateParamFilter('category', id)}
              onQuickSearch={(term) => {
                setSearchDraft(term)
                setSearch(term)
                setPage(1)
              }}
            />

            <div className="products-results-col">
              {catalog.pagination.total > 0 && (
                <div className="mkt-catalog-results-bar">
                  <p className="catalog-results" role="status">
                    {catalog.pagination.total}{' '}
                    {catalog.pagination.total === 1
                      ? 'producto encontrado'
                      : 'productos encontrados'}
                  </p>

                  {activeChips.length > 0 && (
                    <div className="mkt-active-chips" aria-label="Filtros activos">
                      {activeChips.map((chip) => (
                        <button
                          key={chip.key}
                          type="button"
                          className="mkt-chip"
                          onClick={chip.clear}
                          aria-label={`Quitar filtro ${chip.label}`}
                        >
                          {chip.label} <span aria-hidden="true">×</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {catalog.data.length > 0 ? (
                <>
                  <div className="catalog-grid-region" aria-busy={isRefreshing}>
                    <ProductGrid products={catalog.data} />
                  </div>

                  <ProductPagination
                    currentPage={catalog.pagination.page}
                    totalPages={catalog.pagination.total_pages}
                    onPageChange={handlePageChange}
                  />
                </>
              ) : (
                <div className="mkt-catalog-empty" role="status">
                  <h3>Sin resultados</h3>
                  <p>
                    No encontramos productos que coincidan con tu búsqueda
                    o filtros.
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      className="mkt-btn mkt-btn--primary"
                      onClick={handleClearFilters}
                    >
                      Limpiar búsqueda y filtros
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
