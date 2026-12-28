import { Link } from 'react-router'
import SectionEyebrow from '../../components/ui/SectionEyebrow/SectionEyebrow'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'
import './ContactCTA.css'

export default function ContactCTA() {
  return (
    <section
      className="contact-cta"
      aria-labelledby="contact-cta-title"
    >
      <img
        src="/images/contact-cta-bg.webp"
        alt=""
        aria-hidden="true"
        className="contact-cta-bg-img"
        width={1100}
        height={550}
        loading="lazy"
        decoding="async"
      />

      <div className="contact-cta-overlay" aria-hidden="true" />

      <div className="contact-cta-content">
        <SectionEyebrow className="contact-cta-eyebrow">
          ESTAMOS PARA AYUDARTE
        </SectionEyebrow>

        <h2 id="contact-cta-title">
          Tu próximo proyecto
          <span> comienza aquí.</span>
        </h2>

        <p>
          Encuentra los materiales que necesitas
          y recibe atención para llevar tu proyecto
          al siguiente nivel.
        </p>

        <div className="contact-cta-actions">
          <Link to="/contacto" className="contact-cta-primary brand-arrow-host">
            Solicitar información
            <BrandArrow direction="up-right" />
          </Link>

          <Link to="/sucursales" className="contact-cta-secondary brand-arrow-host">
            Encontrar sucursal
            <BrandArrow direction="right" />
          </Link>
        </div>
      </div>
    </section>
  )
}
