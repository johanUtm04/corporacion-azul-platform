import { useState } from 'react'
import { Link } from 'react-router'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'
import type { Product } from '../../types/product'

type ProductCardProps = {
  product: Product
}

// Temporary local images, indexed by WordPress product ID.
const productImages: Record<number, string> = {
  10: '/images/products/cemento-cruz-azul-50kg.webp',
}

export default function ProductCard({ product }: ProductCardProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const imageSrc = product.image_url || productImages[product.id]

  return (
    <article className="product-card">
      <div className="product-card-media">
        {imageSrc && !imageFailed ? (
          <img
            src={imageSrc}
            alt={product.name}
            className="product-card-image"
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="product-card-placeholder">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5" />
              <path d="M12 22V12" />
            </svg>
            <span>Imagen no disponible</span>
          </div>
        )}
      </div>

      <div className="product-card-top">
        <span className="product-card-brand">
          {product.brand ?? 'Sin marca'}
        </span>
        <span className="product-card-id">
          #{product.id}
        </span>
      </div>

      <div className="product-card-content">
        <span className="product-card-category">
          {product.categories.join(' · ') || 'Sin categoría'}
        </span>
        <h2>{product.name}</h2>
      </div>

      <Link to="/contacto" className="product-card-link brand-arrow-host">
        Solicitar información
        <BrandArrow direction="up-right" />
      </Link>
    </article>
  )
}
