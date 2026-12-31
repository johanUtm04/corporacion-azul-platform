export interface BrandSpecialtyGroup {
  name: string
  cardTitle: string
  cardDescription: string
  logo: string
  slug: string
}

// Figma's 4 specialty cards plus "Almacenamiento de Agua" so all 6 WP brands
// map to a true, filterable specialty without fake filters.
export const BRAND_SPECIALTY_GROUPS: readonly BrandSpecialtyGroup[] = [
  {
    name: 'Obra Negra y Estructural',
    cardTitle: 'Estructural y Obra Negra:',
    cardDescription:
      'Fabricantes líderes en cementos, acero y agregados que garantizan la máxima resistencia de tu obra.',
    logo: '/images/brands/cruz-azul.webp',
    slug: 'cruz-azul',
  },
  {
    name: 'Acabados y Adhesivos',
    cardTitle: 'Acabados y Adhesivos:',
    cardDescription:
      'Expertos en adhesivos para pisos, boquillas, estucos y recubrimientos de alta calidad para muros.',
    logo: '/images/brands/cemix.webp',
    slug: 'cemix',
  },
  {
    name: 'Químicos y Protección',
    cardTitle: 'Químicos y Protección:',
    cardDescription:
      'Soluciones técnicas avanzadas en impermeabilizantes, selladores y aditivos para proteger estructuras.',
    logo: '/images/brands/sika.svg',
    slug: 'sika',
  },
  {
    name: 'Acero y Refuerzo',
    cardTitle: 'Acero y Refuerzo:',
    cardDescription:
      'Líderes en varillas, alambres, mallas electrosoldadas y perfiles estructurales de alta resistencia.',
    logo: '/images/brands/deacero.svg',
    slug: 'deacero',
  },
]

const SPECIALTY_BY_SLUG: Record<string, string> = {
  'cruz-azul': 'Obra Negra y Estructural',
  cemix: 'Acabados y Adhesivos',
  crest: 'Acabados y Adhesivos',
  sika: 'Químicos y Protección',
  deacero: 'Acero y Refuerzo',
  rotoplas: 'Almacenamiento de Agua',
}

const DEFAULT_SPECIALTY_ORDER = [
  'Obra Negra y Estructural',
  'Acabados y Adhesivos',
  'Químicos y Protección',
  'Acero y Refuerzo',
  'Almacenamiento de Agua',
]

export function getBrandSpecialty(slug: string): string {
  return SPECIALTY_BY_SLUG[slug] ?? 'Materiales para construcción'
}

export function getAvailableBrandSpecialties(
  slugs: readonly string[]
): string[] {
  const present = new Set(slugs.map(getBrandSpecialty))
  const ordered = DEFAULT_SPECIALTY_ORDER.filter((item) =>
    present.has(item)
  )

  const extras = [...present]
    .filter((item) => !DEFAULT_SPECIALTY_ORDER.includes(item))
    .sort((a, b) => a.localeCompare(b, 'es'))

  return [...ordered, ...extras]
}
