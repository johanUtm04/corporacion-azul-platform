import { useState } from 'react'
import type { ProductFilterOption } from '../../types/product'

interface CatalogSidebarFiltersProps {
  brands: ProductFilterOption[]
  categories: ProductFilterOption[]
  selectedBrand: number | null
  selectedCategory: number | null
  onBrandChange: (id: number | null) => void
  onCategoryChange: (id: number | null) => void
  onQuickSearch: (term: string) => void
  loading?: boolean
  error?: string | null
  onRetry?: () => void
}

const usageOptions = [
  'Impermeabilizante',
  'Pegazulejo',
  'Tinaco',
  'Varilla',
  'Mortero',
]

export default function CatalogSidebarFilters({
  brands,
  categories,
  selectedBrand,
  selectedCategory,
  onBrandChange,
  onCategoryChange,
  onQuickSearch,
  loading = false,
  error = null,
  onRetry,
}: CatalogSidebarFiltersProps) {
  const [open, setOpen] = useState({
    category: true,
    brand: true,
    usage: false,
  })

  function toggle(key: keyof typeof open) {
    setOpen((current) => ({ ...current, [key]: !current[key] }))
  }

  return (
    <aside className="mkt-filter-sidebar" aria-label="Filtros del catálogo">
      {loading && (
        <p className="mkt-sidebar-status" role="status">
          Cargando filtros...
        </p>
      )}

      {error && (
        <div className="mkt-sidebar-status" role="alert">
          <p>{error}</p>
          {onRetry && (
            <button
              type="button"
              className="mkt-btn mkt-btn--outline mkt-btn--small"
              onClick={onRetry}
            >
              Reintentar filtros
            </button>
          )}
        </div>
      )}

      <div className="mkt-accordion-item">
        <button
          type="button"
          className="mkt-accordion-trigger"
          aria-expanded={open.category}
          aria-controls="catalog-filter-category-panel"
          onClick={() => toggle('category')}
        >
          Categoría
          <span className="mkt-accordion-chevron" aria-hidden="true" />
        </button>

        {open.category && (
          <div id="catalog-filter-category-panel" className="mkt-accordion-panel">
            <label className={`mkt-filter-option${selectedCategory === null ? ' mkt-filter-option--selected' : ''}`}>
              <input
                type="radio"
                name="catalog-category-filter"
                checked={selectedCategory === null}
                onChange={() => onCategoryChange(null)}
              />
              <span>Todas las categorías</span>
            </label>

            {categories.map((category) => (
              <label
                key={category.id}
                className={`mkt-filter-option${selectedCategory === category.id ? ' mkt-filter-option--selected' : ''}`}
              >
                <input
                  type="radio"
                  name="catalog-category-filter"
                  checked={selectedCategory === category.id}
                  onChange={() => onCategoryChange(category.id)}
                />
                <span>{category.name}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="mkt-accordion-item">
        <button
          type="button"
          className="mkt-accordion-trigger"
          aria-expanded={open.brand}
          aria-controls="catalog-filter-brand-panel"
          onClick={() => toggle('brand')}
        >
          Marca
          <span className="mkt-accordion-chevron" aria-hidden="true" />
        </button>

        {open.brand && (
          <div id="catalog-filter-brand-panel" className="mkt-accordion-panel">
            <label className={`mkt-filter-option${selectedBrand === null ? ' mkt-filter-option--selected' : ''}`}>
              <input
                type="radio"
                name="catalog-brand-filter"
                checked={selectedBrand === null}
                onChange={() => onBrandChange(null)}
              />
              <span>Todas las marcas</span>
            </label>

            {brands.map((brand) => (
              <label
                key={brand.id}
                className={`mkt-filter-option${selectedBrand === brand.id ? ' mkt-filter-option--selected' : ''}`}
              >
                <input
                  type="radio"
                  name="catalog-brand-filter"
                  checked={selectedBrand === brand.id}
                  onChange={() => onBrandChange(brand.id)}
                />
                <span>{brand.name}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="mkt-accordion-item">
        <button
          type="button"
          className="mkt-accordion-trigger"
          aria-expanded={open.usage}
          aria-controls="catalog-filter-usage-panel"
          onClick={() => toggle('usage')}
        >
          Uso / Aplicación
          <span className="mkt-accordion-chevron" aria-hidden="true" />
        </button>

        {open.usage && (
          <div id="catalog-filter-usage-panel" className="mkt-accordion-panel mkt-usage-chips">
            {usageOptions.map((term) => (
              <button
                key={term}
                type="button"
                className="mkt-chip"
                onClick={() => onQuickSearch(term)}
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}
