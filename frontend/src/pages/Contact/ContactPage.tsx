import { useState } from 'react'
import { Link } from 'react-router'
import PageHeroSplit from '../../components/marketing/PageHeroSplit'
import NumberedFeatureStrip from '../../components/marketing/NumberedFeatureStrip'
import CtaBanner from '../../components/marketing/CtaBanner'
import ContactForm from '../../features/contact/ContactForm'
import MexicoMapSvg from '../../features/branches/MexicoMapSvg'
import { branches } from '../../features/branches/branches'
import {
  buildWhatsAppUrl,
} from '../../features/contact/whatsapp'
import {
  CORPORATE_ALT_PHONE_DISPLAY,
  CORPORATE_ALT_PHONE_E164,
  CORPORATE_EMAIL,
  CORPORATE_HOURS,
  CORPORATE_PHONE_DISPLAY,
  CORPORATE_PHONE_E164,
  CORPORATE_WHATSAPP_DISPLAY,
  CORPORATE_WHATSAPP_PHONE,
} from '../../lib/contactInfo'
import './ContactPage.css'

const channelCards = [
  {
    number: '01.',
    title: 'Ventas',
    description: 'Solicita información sobre productos o cotizaciones.',
    subject: 'Solicitar cotización',
  },
  {
    number: '02.',
    title: 'Sucursales',
    description: 'Encuentra el punto de atención más cercano.',
    subject: 'Consultar sucursales y cobertura',
  },
  {
    number: '03.',
    title: 'Atención general',
    description: 'Resuelve dudas sobre nuestros productos y servicios.',
    subject: 'Atención al cliente',
  },
]

export default function ContactPage() {
  const [subjectRequest, setSubjectRequest] = useState<{
    value: string
    tick: number
  } | null>(null)

  function scrollToForm() {
    const target = document.getElementById('formulario-contacto')
    if (!target) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  function handleChannelSelect(index: number) {
    const channel = channelCards[index]
    if (!channel) return

    setSubjectRequest((current) => ({
      value: channel.subject,
      tick: (current?.tick ?? 0) + 1,
    }))
    scrollToForm()
  }

  return (
    <div className="mkt-page contact-figma-page">
      <PageHeroSplit
        eyebrow="CONTACTO"
        titleLines={['Hablemos sobre tu', 'proyecto']}
        description="Nuestro equipo está listo para orientarte y ayudarte a encontrar la opción adecuada."
        image="/images/projects/technical-blueprints.webp"
        imageAlt="Especialista elaborando planos técnicos de construcción"
        headingId="contact-page-title"
        actions={
          <a
            href="#formulario-contacto"
            className="mkt-btn mkt-btn--primary"
            onClick={(event) => {
              event.preventDefault()
              scrollToForm()
            }}
          >
            Contáctanos
          </a>
        }
      />

      <section className="mkt-section contact-channels-band" aria-label="Canales de atención">
        <div className="mkt-container">
          <NumberedFeatureStrip
            items={channelCards}
            columns={3}
            onItemClick={handleChannelSelect}
          />
        </div>
      </section>

      <section
        id="formulario-contacto"
        className="mkt-section mkt-section--tint contact-form-section"
        aria-labelledby="contact-form-section-title"
      >
        <div className="mkt-container">
          <div className="contact-figma-split">
            <div className="contact-figma-form-col">
              <h2 id="contact-form-section-title" className="contact-col-heading">
                Contáctanos
              </h2>

              <div className="contact-underline-scope">
                <ContactForm subjectRequest={subjectRequest} />
              </div>
            </div>

            <aside className="contact-direct-col" aria-labelledby="contact-direct-title">
              <h2 id="contact-direct-title" className="contact-col-heading">
                ¿Prefieres hablar directamente?
              </h2>

              <div className="contact-direct-list">
                <div className="contact-direct-item">
                  <h3>WhatsApp</h3>
                  <a
                    href={buildWhatsAppUrl(CORPORATE_WHATSAPP_PHONE)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Escribir por WhatsApp a Corporación Azul (se abre en pestaña nueva)"
                  >
                    {CORPORATE_WHATSAPP_DISPLAY}
                  </a>
                </div>

                <div className="contact-direct-item">
                  <h3>Atención Comercial</h3>
                  <a href={`tel:${CORPORATE_PHONE_E164}`}>
                    +52 {CORPORATE_PHONE_DISPLAY}
                  </a>
                  <a
                    href={`tel:${CORPORATE_ALT_PHONE_E164}`}
                    className="contact-direct-secondary"
                  >
                    {CORPORATE_ALT_PHONE_DISPLAY}
                  </a>
                </div>

                <div className="contact-direct-item">
                  <h3>Correo</h3>
                  <a href={`mailto:${CORPORATE_EMAIL}`} className="contact-direct-email">
                    {CORPORATE_EMAIL}
                  </a>
                </div>

                <div className="contact-direct-item">
                  <h3>Horario:</h3>
                  <p>{CORPORATE_HOURS}</p>
                </div>
              </div>

              <div className="contact-direct-followup">
                <h3>¿Cómo seguimos tu solicitud?</h3>
                <ol>
                  <li>
                    <strong>Recibimos tu mensaje</strong> y lo canalizamos con el equipo comercial.
                  </li>
                  <li>
                    <strong>Revisamos materiales y cobertura</strong> en tu zona o sucursal.
                  </li>
                  <li>
                    <strong>Te contactamos</strong> para cotizar o agendar entrega.
                  </li>
                </ol>

                <div className="contact-direct-links">
                  <Link to="/sucursales" className="contact-followup-link">
                    Buscar una sucursal
                  </Link>
                  <Link to="/marcas" className="contact-followup-link">
                    Ver marcas aliadas
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <CtaBanner
        title="¿Buscas una sucursal?"
        description="Encuentra el punto de atención más cercano a tu proyecto."
        buttonLabel="Ver sucursales"
        to="/sucursales"
        media={
          <MexicoMapSvg
            branches={branches}
            label="Mapa de México con las sucursales de Corporación Azul"
          />
        }
      />
    </div>
  )
}
