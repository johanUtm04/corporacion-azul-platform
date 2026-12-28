import { Link } from 'react-router'
import SectionEyebrow from '../../components/ui/SectionEyebrow/SectionEyebrow'
import BrandArrow from '../../components/ui/BrandArrow/BrandArrow'
import './FeaturedBrands.css'

interface FeaturedBrand {
  name: string
  logo: string
  width: number
  height: number
  websiteUrl: string
}

const brands: FeaturedBrand[] = [
  {
    name: 'Cruz Azul',
    logo: '/images/brands/cruz-azul.webp',
    width: 450,
    height: 156,
    websiteUrl: 'https://cementocruzazul.com.mx/',
  },
  {
    name: 'CEMIX',
    logo: '/images/brands/cemix.webp',
    width: 711,
    height: 223,
    websiteUrl: 'https://saint-gobain.com.mx/cemix',
  },
  {
    name: 'SIKA',
    logo: '/images/brands/sika.svg',
    width: 100,
    height: 86,
    websiteUrl: 'https://mex.sika.com/',
  },
  {
    name: 'ROTOPLAS',
    logo: '/images/brands/rotoplas.svg',
    width: 500,
    height: 200,
    websiteUrl: 'https://rotoplas.com/',
  },
  {
    name: 'DEACERO',
    logo: '/images/brands/deacero.svg',
    width: 582,
    height: 201,
    websiteUrl: 'https://www.deacero.com/',
  },
  {
    name: 'CREST',
    logo: '/images/brands/crest.svg',
    width: 237,
    height: 61,
    websiteUrl: 'https://crest.com.mx/',
  },
]

export default function FeaturedBrands() {
  return (
    <section
      className="featured-brands"
      aria-labelledby="featured-brands-title"
    >
      <div className="featured-brands-header">
        <div>
          <SectionEyebrow className="featured-brands-eyebrow">
            NUESTRO PORTAFOLIO
          </SectionEyebrow>

          <h2 id="featured-brands-title">
            Marcas que acompañan
            <span> cada proyecto.</span>
          </h2>

          <p>
            Conoce algunas de las marcas que forman
            parte de nuestra oferta de materiales
            y soluciones para construcción.
          </p>
        </div>

        <Link to="/marcas" className="featured-brands-link brand-arrow-host">
          Explorar marcas
          <BrandArrow direction="up-right" />
        </Link>
      </div>

      <ul className="featured-brands-grid">
        {brands.map((brand) => (
          <li className="brand-card" key={brand.name}>
            <a
              href={brand.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="brand-card-link brand-arrow-host"
              aria-label={`Visitar sitio oficial de ${brand.name} (se abre en pestaña nueva)`}
            >
              <span className="brand-card-logo-wrap">
                <img
                  src={brand.logo}
                  alt={brand.name}
                  className="brand-card-logo"
                  width={brand.width}
                  height={brand.height}
                  loading="lazy"
                  decoding="async"
                />
              </span>

              <h3 className="brand-card-name">{brand.name}</h3>

              <span className="brand-card-visit">
                Sitio oficial <BrandArrow direction="up-right" />
              </span>
            </a>

            <span className="brand-card-accent" aria-hidden="true" />
          </li>
        ))}
      </ul>
    </section>
  )
}
