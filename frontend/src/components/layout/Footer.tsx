import { NavLink } from 'react-router'
import {
  CORPORATE_EMAIL,
  CORPORATE_PHONE_DISPLAY,
  CORPORATE_PHONE_E164,
  CORPORATE_SOCIALS,
} from '../../lib/contactInfo'
import { usePrivacyNotice } from './privacyNotice'

const exploreLinks = [
  { label: 'Productos', path: '/productos' },
  { label: 'Marcas', path: '/marcas' },
  { label: 'Sucursales', path: '/sucursales' },
  { label: 'Casos de éxito', path: '/casos-de-exito' },
]

function SocialIcon({ name }: { name: string }) {
  if (name === 'facebook') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
      </svg>
    )
  }

  if (name === 'instagram') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
      </svg>
    )
  }

  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9C22 15.1 22 12 22 12s0-3.1-.4-4.8Z"
        fill="currentColor"
      />
      <path d="M10 15.2V8.8l5.3 3.2-5.3 3.2Z" fill="#ffffff" />
    </svg>
  )
}

export default function Footer() {
  const { openPrivacyNotice } = usePrivacyNotice()

  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-brand">
          <NavLink
            to="/"
            className="footer-logo"
            aria-label="Corporación Azul - Inicio"
          >
            <img
              src="/images/corporacion-azul-logo.png"
              alt="Corporación Azul"
            />
          </NavLink>

          <p>
            Construimos relaciones, soluciones y oportunidades
            para impulsar proyectos en distintas regiones de México.
          </p>
        </div>

        <div className="footer-column">
          <h3>Explorar</h3>

          {exploreLinks.map((link) => (
            <NavLink key={link.path} to={link.path}>
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="footer-column">
          <h3>Empresa</h3>

          <NavLink to="/nosotros">Sobre nosotros</NavLink>
          <NavLink to="/contacto">Contacto</NavLink>
        </div>

        <div className="footer-column footer-contact-col">
          <h3>Contacto</h3>

          <a href={`mailto:${CORPORATE_EMAIL}`}>
            {CORPORATE_EMAIL}
          </a>
          <a href={`tel:${CORPORATE_PHONE_E164}`}>
            {CORPORATE_PHONE_DISPLAY}
          </a>
          <strong className="footer-country">México</strong>
        </div>
      </div>

      <div className="footer-bottom-bar">
        <div className="footer-bottom">
          <span className="footer-copy">
            © {new Date().getFullYear()} Corporación Azul.
            Todos los derechos reservados.
          </span>

          <button
            type="button"
            className="footer-privacy-btn"
            onClick={openPrivacyNotice}
          >
            Aviso de Privacidad
          </button>

          <div className="footer-socials">
            {CORPORATE_SOCIALS.map((social) => (
              <a
                key={social.name}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${social.name} de Corporación Azul (se abre en pestaña nueva)`}
              >
                <SocialIcon name={social.icon} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
