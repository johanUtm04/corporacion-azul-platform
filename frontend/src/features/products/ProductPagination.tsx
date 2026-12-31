import { getPaginationTokens } from './paginationUtils'
import './ProductPagination.css'

type ProductPaginationProps = {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

export default function ProductPagination({
  currentPage,
  totalPages,
  onPageChange,
}: ProductPaginationProps) {
  if (totalPages <= 1) return null

  const tokens = getPaginationTokens(currentPage, totalPages)

  return (
    <nav
      className="product-pagination pagination-figma"
      aria-label="Paginación de productos"
    >
      <button
        type="button"
        className="pagination-figma-btn pagination-figma-prev"
        disabled={currentPage <= 1}
        aria-label="Página anterior"
        onClick={() => onPageChange(currentPage - 1)}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m14 6-6 6 6 6" />
        </svg>
      </button>

      {tokens.map((token, index) => {
        if (token === 'ellipsis') {
          return (
            <span key={`ellipsis-${index}`} className="pagination-figma-ellipsis" aria-hidden="true">
              …
            </span>
          )
        }

        const isActive = token === currentPage

        return (
          <span key={token} className="pagination-figma-group">
            {index > 0 && tokens[index - 1] !== 'ellipsis' && (
              <span className="pagination-figma-sep" aria-hidden="true">
                |
              </span>
            )}
            <button
              type="button"
              className={`pagination-figma-btn${isActive ? ' is-active' : ''}`}
              aria-label={`Ir a página ${token}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onPageChange(token)}
            >
              {token}
            </button>
          </span>
        )
      })}

      <button
        type="button"
        className="pagination-figma-btn pagination-figma-next"
        disabled={currentPage >= totalPages}
        aria-label="Página siguiente"
        onClick={() => onPageChange(currentPage + 1)}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m10 6 6 6-6 6" />
        </svg>
      </button>
    </nav>
  )
}
