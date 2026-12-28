import './NotFoundPage.css'
import { Link } from 'react-router'

const recoveryLinks = [
  {
    to: '/productos',
    title: 'Ver productos',
    description: 'Explora nuestro catálogo de materiales.',
  },
  {
    to: '/sucursales',
    title: 'Buscar sucursales',
    description: 'Encuentra la más cercana en el mapa.',
  },
  {
    to: '/contacto',
    title: 'Ir a contacto',
    description: 'Escríbenos para cotizar o resolver dudas.',
  },
]

export default function NotFoundPage() {
  return (
    <section className="catalog-page not-found-page" aria-labelledby="not-found-title">
      <span className="catalog-eyebrow">ERROR 404</span>

      <h1 id="not-found-title">Página no encontrada</h1>

      <p className="catalog-description">
        Lo sentimos, la página que buscas no existe
        o ha cambiado de dirección.
      </p>

      <Link to="/" className="btn-primary">
        Volver al inicio
      </Link>

      <div className="not-found-recovery" role="list" aria-label="Secciones principales">
        {recoveryLinks.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            role="listitem"
            className="not-found-card"
          >
            <strong>{item.title}</strong>
            <span>{item.description}</span>
            <span className="not-found-card-arrow" aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
