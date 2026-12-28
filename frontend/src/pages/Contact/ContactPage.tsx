import { Link } from 'react-router'
import ContactForm from '../../features/contact/ContactForm'
import SectionEyebrow from '../../components/ui/SectionEyebrow/SectionEyebrow'
import HeaderBlueprint from '../../components/ui/HeaderBlueprint/HeaderBlueprint'
import './ContactPage.css'

export default function ContactPage() {
  return (
    <section
      className="catalog-page contact-catalog-page"
      aria-labelledby="contact-page-title"
    >
      <HeaderBlueprint />
      <SectionEyebrow className="catalog-eyebrow">
        ESTAMOS PARA AYUDARTE
      </SectionEyebrow>

      <h1 id="contact-page-title">Contacto</h1>

      <p className="catalog-description">
        ¿Tienes alguna pregunta sobre nuestros productos,
        sucursales o servicios? Envíanos un mensaje.
      </p>

      <div className="contact-page-layout">
        <div className="contact-page-form-col">
          <ContactForm />
        </div>

        <aside
          className="contact-side-panel"
          aria-label="Cómo trabajamos tu solicitud"
        >
          <div className="contact-side-signature" aria-hidden="true">
            <span className="contact-side-signature-blue" />
            <span className="contact-side-signature-red" />
          </div>

          <h2>Hablemos de tu proyecto</h2>

          <p className="contact-side-intro">
            Cuéntanos qué materiales buscas o qué necesitas
            para tu obra. Te atendemos de forma directa.
          </p>

          <h3 className="contact-side-subtitle">¿Cómo seguimos?</h3>

          <ol className="contact-steps">
            <li>
              <span className="contact-step-number" aria-hidden="true">01</span>
              <div>
                <strong>Recibimos tu mensaje</strong>
                <p>Tu solicitud llega directo a nuestro equipo.</p>
              </div>
            </li>

            <li>
              <span className="contact-step-number" aria-hidden="true">02</span>
              <div>
                <strong>Revisamos tu solicitud</strong>
                <p>Revisamos materiales, marcas y cobertura para tu zona.</p>
              </div>
            </li>

            <li>
              <span className="contact-step-number contact-step-number--accent" aria-hidden="true">03</span>
              <div>
                <strong>Te contactamos</strong>
                <p>Un asesor te responde para cotizar o agendar entrega.</p>
              </div>
            </li>
          </ol>

          <div className="contact-side-links">
            <Link to="/sucursales" className="contact-side-link">
              <span className="contact-side-link-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </span>
              <span className="contact-side-link-text">
                <strong>Buscar una sucursal</strong>
                <small>Encuéntrala en el mapa interactivo</small>
              </span>
              <span className="contact-side-arrow" aria-hidden="true">→</span>
            </Link>

            <Link to="/marcas" className="contact-side-link">
              <span className="contact-side-link-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                  <path d="m3.3 7 8.7 5 8.7-5" />
                  <path d="M12 22V12" />
                </svg>
              </span>
              <span className="contact-side-link-text">
                <strong>Ver marcas aliadas</strong>
                <small>Conoce el portafolio que distribuimos</small>
              </span>
              <span className="contact-side-arrow" aria-hidden="true">→</span>
            </Link>
          </div>

          <svg
            className="contact-side-watermark"
            width="220"
            height="180"
            viewBox="0 0 220 180"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M10 170L110 70L210 170"
              stroke="#ffffff"
              strokeWidth="26"
            />
            <path
              d="M10 115L110 15L210 115"
              stroke="#c92f3b"
              strokeWidth="26"
            />
          </svg>
        </aside>
      </div>
    </section>
  )
}
