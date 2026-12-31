import PageHeroSplit from '../../components/marketing/PageHeroSplit'
import SectionHeading from '../../components/marketing/SectionHeading'
import NumberedFeatureStrip from '../../components/marketing/NumberedFeatureStrip'
import StatsBar from '../../components/marketing/StatsBar'
import CtaBanner from '../../components/marketing/CtaBanner'
import './AboutUsPage.css'

const values = [
  {
    number: '01.',
    title: 'Compromiso',
    description: 'Trabajamos con responsabilidad en cada proyecto.',
  },
  {
    number: '02.',
    title: 'Cercanía',
    description:
      'Construimos relaciones basadas en atención y colaboración.',
  },
  {
    number: '03.',
    title: 'Experiencia',
    description:
      'Aplicamos conocimiento adquirido a través de nuestra trayectoria.',
  },
  {
    number: '04.',
    title: 'Crecimiento',
    description:
      'Buscamos evolucionar junto a nuestros clientes y equipos.',
  },
]

// Official mission and vision published on corporacionazul.com.mx/nosotros-page
const missionText =
  'En Corporación Azul nos dedicamos a ofrecer soluciones integrales en el avituallamiento y producción eficiente de materiales para la construcción. Nuestro valor se complementa gracias a nuestros aliados y a una red de ventas que brinda asesoría técnica y personalizada a todos nuestros clientes.'

const visionText =
  'De manera simétrica al crecimiento de nuestros aliados, buscamos ser el combustible de la industria constructora en todos los lugares donde tengamos presencia. Crear una experiencia y una filosofía de servicio positivo y mejora continua que nos permita consolidarnos como el mayor distribuidor de productos Cruz Azul en el país.'

const historyPhotos = [
  {
    src: '/images/hero/team-specialists.webp',
    alt: 'Equipo humano de Corporación Azul y Cruz Azul',
  },
  {
    src: '/images/hero/construction-project.webp',
    alt: 'Proyecto de construcción en etapa estructural',
  },
  {
    src: '/images/hero/distribution-plant.webp',
    alt: 'Planta de distribución de materiales',
  },
]

// TODO: Confirm official milestone years and corporate events with marketing.
const milestones = [
  {
    year: '2018',
    title: 'Consolidación regional',
    text: 'Fortalecemos nuestra red comercial y distribución de materiales en el Bajío.',
  },
  {
    year: '2020',
    title: 'Alianzas estratégicas',
    text: 'Integramos nuevas marcas aliadas y ampliamos nuestro portafolio de soluciones.',
  },
  {
    year: '2022',
    title: 'Expansión de cobertura',
    text: 'Sumamos sucursales y capacidad logística para llegar a más proyectos.',
  },
  {
    year: '2024',
    title: 'Servicio integral',
    text: 'Refinamos la asesoría técnica y el abasto coordinado para cada tipo de obra.',
  },
  {
    year: '2026',
    title: 'Transformación digital',
    text: 'Impulsamos nuestra plataforma digital para conectar marcas, sucursales y clientes.',
  },
]

function scrollToHistory() {
  const target = document.getElementById('nuestra-historia')
  if (!target) return

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({
    behavior: reduced ? 'auto' : 'smooth',
    block: 'start',
  })
}

export default function AboutUsPage() {
  return (
    <div className="mkt-page about-figma-page">
      <PageHeroSplit
        eyebrow="NOSOTROS"
        titleLines={['Construimos', 'más que', 'proyectos']}
        description="Somos un grupo que integra experiencia, personas y soluciones para acompañar el desarrollo de distintos mercados."
        image="/images/hero/site-supervisor.webp"
        imageAlt="Supervisor de Corporación Azul en obra"
        variant="text-above-image"
        headingId="about-title"
        actions={
          <a
            href="#nuestra-historia"
            className="mkt-btn mkt-btn--primary"
            onClick={(event) => {
              event.preventDefault()
              scrollToHistory()
            }}
          >
            Conoce nuestra historia
          </a>
        }
      />

      <section
        id="nuestra-historia"
        className="mkt-section about-history-section"
        aria-labelledby="about-history-title"
      >
        <div className="mkt-container">
          <SectionHeading
            id="about-history-title"
            title="Nuestra historia"
            subtitle="Una visión que ha crecido con cada proyecto"
            subtitleUnderlined
          />

          <div className="about-history-photos">
            {historyPhotos.map((photo) => (
              <div key={photo.src} className="about-history-photo">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            ))}
          </div>

          <div className="about-history-texts">
            <p>
              <strong>Corporación Azul</strong> ha construido una
              trayectoria basada en <strong>experiencia</strong>,
              colaboración y capacidad para responder a distintas
              necesidades.
            </p>

            <p>
              Nuestro <strong>crecimiento</strong> se ha desarrollado
              junto a clientes, equipos y marcas que forman parte de
              nuestra operación.
            </p>
          </div>

          <div className="about-mv-grid">
            <article className="about-mv-card">
              <h3>Misión</h3>
              <p>{missionText}</p>
            </article>

            <article className="about-mv-card">
              <h3>Visión</h3>
              <p>{visionText}</p>
            </article>
          </div>
        </div>
      </section>

      <section className="mkt-section mkt-section--tint" aria-labelledby="about-values-title">
        <div className="mkt-container">
          <h2 id="about-values-title" className="sr-only">
            Nuestros valores
          </h2>

          <NumberedFeatureStrip items={values} columns={4} />

          <p className="about-official-values">
            <strong>Valores corporativos:</strong> Lealtad · Servicio de calidad · Responsabilidad · Entrega a domicilio · Honestidad · Confianza
          </p>
        </div>
      </section>

      <StatsBar fourthLabel="Colaboradores" />

      <section className="mkt-section" aria-labelledby="evolution-title">
        <div className="mkt-container">
          <SectionHeading id="evolution-title" title="Nuestra evolución" />

          <ol className="timeline-list">
            {milestones.map((item) => (
              <li key={item.year} className="timeline-item">
                <span className="timeline-year">{item.year}</span>
                <span className="timeline-node-row" aria-hidden="true">
                  <span className="timeline-node-line" />
                  <span className="timeline-node-dot" />
                  <span className="timeline-node-line" />
                </span>
                <span className="timeline-connector" aria-hidden="true" />
                <div className="timeline-card">
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <CtaBanner
        title="Conoce más de Corporación Azul"
        description="Explora nuestras marcas, sucursales y soluciones."
        buttonLabel="Conoce nuestras marcas"
        to="/marcas"
      />
    </div>
  )
}
