import { useState } from 'react'
import { Link } from 'react-router'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'
import { getLocalProductImage } from './catalogSnapshot'
import type { Product } from '../../types/product'

type ProductCardProps = {
  product: Product
}

export default function ProductCard({ product }: ProductCardProps) {
  const localImage = getLocalProductImage(product.slug)
  const [useRemote, setUseRemote] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)

  const imageSrc = useRemote
    ? product.image_url || undefined
    : localImage || product.image_url || undefined

  function handleImageError() {
    if (!useRemote && product.image_url) {
      setUseRemote(true)
    } else {
      setImageFailed(true)
    }
  }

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
            onError={handleImageError}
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

      <div className="product-card-content">
        <h2 className="product-card-name">{product.name}</h2>

        <p className="product-card-brand-line">
          Marca: <strong>{product.brand ?? 'Sin marca'}</strong>
        </p>

        {product.categories.length > 0 && (
          <span className="product-card-category">
            {product.categories.join(' · ')}
          </span>
        )}
      </div>

      <Link to="/contacto" className="product-card-link brand-arrow-host">
        Solicitar información
        <BrandArrow direction="up-right" />
      </Link>
    </article>
  )
}
