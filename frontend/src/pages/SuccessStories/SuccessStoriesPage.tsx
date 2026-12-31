import { useState } from 'react'
import PageHeroSplit from '../../components/marketing/PageHeroSplit'
import SectionHeading from '../../components/marketing/SectionHeading'
import StatsBar from '../../components/marketing/StatsBar'
import CtaBanner from '../../components/marketing/CtaBanner'
import { caseStudies, type CaseStudy } from '../../features/cases/casesData'
import CaseDetailModal from '../../features/cases/CaseDetailModal'
import './SuccessStoriesPage.css'

function scrollToId(id: string) {
  const target = document.getElementById(id)
  if (!target) return

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  target.scrollIntoView({
    behavior: reduced ? 'auto' : 'smooth',
    block: 'start',
  })
}

export default function SuccessStoriesPage() {
  const [activeCase, setActiveCase] = useState<CaseStudy | null>(null)
  const featured = caseStudies[0]

  return (
    <div className="mkt-page cases-figma-page">
      <PageHeroSplit
        eyebrow="Casos de éxito"
        titleLines={['Proyectos que', 'hablan por', 'nosotros']}
        description="Conoce experiencias y proyectos donde coordinación, soluciones y acompañamiento hicieron la diferencia."
        image="/images/hero/site-supervisor.webp"
        imageAlt="Supervisor de obra en un proyecto de construcción"
        variant="text-above-image"
        headingId="success-stories-title"
        actions={
          <a
            href="#caso-destacado"
            className="mkt-btn mkt-btn--primary"
            onClick={(event) => {
              event.preventDefault()
              scrollToId('caso-destacado')
            }}
          >
            Ver casos
          </a>
        }
      />

      <section
        id="caso-destacado"
        className="mkt-section cases-featured-section"
        aria-labelledby="featured-case-heading"
      >
        <div className="mkt-container">
          <SectionHeading
            id="featured-case-heading"
            title="Caso destacado"
            align="left"
          />

          <div className="case-featured-grid">
            <div className="case-featured-media">
              <img
                src={featured.image}
                alt={featured.imageAlt}
                loading="lazy"
                decoding="async"
              />
            </div>

            <div className="case-featured-content">
              <h3 className="case-featured-sector">{featured.sector}</h3>
              <p className="case-featured-subtitle">{featured.title}</p>

              <div className="case-featured-block">
                <h4 className="case-block-label">Reto</h4>
                <p>{featured.reto}</p>
              </div>

              <div className="case-featured-block">
                <h4 className="case-block-label">Solución</h4>
                <p>{featured.solucion}</p>
              </div>

              <button
                type="button"
                className="mkt-btn mkt-btn--primary brand-arrow-host"
                onClick={() => setActiveCase(featured)}
              >
                Ver caso completo
              </button>
            </div>
          </div>
        </div>
      </section>

      <section
        id="mas-casos"
        className="mkt-section mkt-section--tint cases-grid-section"
        aria-labelledby="more-cases-heading"
      >
        <div className="mkt-container">
          <SectionHeading
            id="more-cases-heading"
            title="Más casos de éxito"
            subtitle="Experiencias que reflejan nuestra forma de trabajar"
            subtitleUnderlined
          />

          <div className="cases-grid">
            {caseStudies.map((item) => (
              <article key={item.id} className="case-card">
                <div className="case-card-media">
                  <img
                    src={item.image}
                    alt={item.imageAlt}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="case-card-body">
                  <span className="case-card-sector">{item.sector}</span>
                  <h3>{item.title}</h3>
                </div>
                <div className="case-card-footer">
                  <button
                    type="button"
                    className="mkt-btn mkt-btn--primary mkt-btn--small"
                    onClick={() => setActiveCase(item)}
                  >
                    Ver caso
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <StatsBar />

      <CtaBanner
        title="Hablemos de tu proyecto"
        description="Nuestro equipo puede ayudarte a encontrar soluciones para las necesidades de tu proyecto."
        buttonLabel="Contáctanos"
        to="/contacto"
      />

      {activeCase && (
        <CaseDetailModal
          caseStudy={activeCase}
          onClose={() => setActiveCase(null)}
        />
      )}
    </div>
  )
}
