import { Link } from 'react-router'
import SectionEyebrow from '../../components/ui/SectionEyebrow/SectionEyebrow'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'
import './HomeHero.css'

export default function HomeHero() {
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <img
        src="/images/hero-single.webp"
        alt=""
        aria-hidden="true"
        className="home-hero-bg-img"
        width={1600}
        height={1000}
        fetchPriority="high"
        decoding="async"
      />

      <div className="home-hero-overlay" aria-hidden="true" />

      <div className="home-hero-inner">
        <div className="home-hero-content">
          <SectionEyebrow className="home-hero-eyebrow" accent="blue">
            CORPORACIÓN AZUL
          </SectionEyebrow>

          <h1 id="home-hero-title">
            Materiales para la construcción
            <span> cerca de ti</span>
          </h1>

          <p>
            Descubre nuestras marcas, explora materiales para tu proyecto y
            encuentra soluciones para cada etapa de construcción.
          </p>

          <div className="home-hero-actions">
            <Link to="/productos" className="home-hero-primary-btn brand-arrow-host">
              Explorar productos
              <BrandArrow direction="up-right" />
            </Link>

            <Link to="/contacto" className="home-hero-secondary-btn brand-arrow-host">
              Solicitar información
              <BrandArrow direction="right" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
