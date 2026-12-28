import { Link } from 'react-router'
import SectionEyebrow from '../../components/ui/SectionEyebrow/SectionEyebrow'
import HeaderBlueprint from '../../components/ui/HeaderBlueprint/HeaderBlueprint'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'
import './AboutUsPage.css'
export default function AboutUsPage() {
  return (
    <section
      className="catalog-page about-catalog-page"
      aria-labelledby="about-title"
    >
      <HeaderBlueprint />
      <SectionEyebrow className="catalog-eyebrow">
        CONÓCENOS
      </SectionEyebrow>

      <h1 id="about-title">Nosotros</h1>

      <p className="catalog-description">
        Conoce más sobre Corporación Azul,
        nuestras marcas y las soluciones
        que ofrecemos para proyectos de construcción.
      </p>

      <div className="about-content">
        <h2>Conoce Corporación Azul</h2>

        <p>
          Estamos preparando esta sección
          para compartir más información
          sobre nuestra empresa y su trayectoria.
        </p>

        <div className="about-actions">
          <Link to="/marcas" className="btn-primary">
            Explorar marcas
          </Link>

          <Link to="/sucursales" className="about-secondary brand-arrow-host">
            Ver sucursales <BrandArrow direction="right" />
          </Link>
        </div>
      </div>
    </section>
  )
}
