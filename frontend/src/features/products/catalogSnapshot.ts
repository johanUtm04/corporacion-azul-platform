import type { Product, ProductFiltersResponse } from '../../types/product'

// Fallback snapshot of the real staging catalog (24 products, 6 brands, 8 categories).
// Used only when the live Laravel API cannot be reached (e.g. CORS-blocked PR previews
// on *.corporacion-azul-platform.pages.dev subdomains or temporary upstream timeouts).
// Staging and production always prefer live WordPress data first.

export const catalogSnapshotProducts: Product[] = [
  {
    "id": 10,
    "name": "Cemento Cruz Azul CPC 30R RS 50 kg",
    "slug": "cemento-cruz-azul-cpc-30r-rs-50-kg",
    "brand": "Cruz Azul",
    "categories": [
      "Cementos y Morteros"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/20"
  },
  {
    "id": 22,
    "name": "Mortero Cruz Azul para Albañilería 50 kg",
    "slug": "mortero-cruz-azul-albanileria",
    "brand": "Cruz Azul",
    "categories": [
      "Cementos y Morteros"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/21"
  },
  {
    "id": 24,
    "name": "Pegazulejo Cruz Azul Basic",
    "slug": "pegazulejo-cruz-azul-basic",
    "brand": "Cruz Azul",
    "categories": [
      "Adhesivos para Pisos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/23"
  },
  {
    "id": 26,
    "name": "Pegazulejo Cruz Azul Súper",
    "slug": "pegazulejo-cruz-azul-super",
    "brand": "Cruz Azul",
    "categories": [
      "Adhesivos para Pisos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/25"
  },
  {
    "id": 28,
    "name": "Cemix PSP+ Porcelánico",
    "slug": "cemix-psp-porcelanico",
    "brand": "Cemix",
    "categories": [
      "Adhesivos para Pisos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/27"
  },
  {
    "id": 30,
    "name": "Cemix Boquillex Plus 10 kg",
    "slug": "cemix-boquillex-plus",
    "brand": "Cemix",
    "categories": [
      "Boquillas y Juntas"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/29"
  },
  {
    "id": 32,
    "name": "Cemix Adeblok Plus",
    "slug": "cemix-adeblok-plus",
    "brand": "Cemix",
    "categories": [
      "Estucos y Recubrimientos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/31"
  },
  {
    "id": 34,
    "name": "Cemix Impercool 5 Años Fibratado",
    "slug": "cemix-impercool-5-anos-fibratado",
    "brand": "Cemix",
    "categories": [
      "Impermeabilizantes y Selladores"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/33"
  },
  {
    "id": 36,
    "name": "Sika-1 Impermeabilizante Integral",
    "slug": "sika-1-impermeabilizante-integral",
    "brand": "Sika",
    "categories": [
      "Impermeabilizantes y Selladores"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/35"
  },
  {
    "id": 38,
    "name": "SikaLatex N Aditivo para Morteros",
    "slug": "sikalatex-n-aditivo-para-morteros",
    "brand": "Sika",
    "categories": [
      "Aditivos para Concreto"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/37"
  },
  {
    "id": 40,
    "name": "Sikaflex Construction+ Sellador de Poliuretano",
    "slug": "sikaflex-construction-plus",
    "brand": "Sika",
    "categories": [
      "Boquillas y Juntas"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/39"
  },
  {
    "id": 42,
    "name": "SikaFill-233 Cemento Plástico Acrílico",
    "slug": "sikafill-233-cemento-plastico",
    "brand": "Sika",
    "categories": [
      "Impermeabilizantes y Selladores"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/41"
  },
  {
    "id": 44,
    "name": "Deacero Varilla Corrugada Grado 42",
    "slug": "deacero-varilla-grado-42",
    "brand": "Deacero",
    "categories": [
      "Aceros y Refuerzos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/43"
  },
  {
    "id": 46,
    "name": "Deacero Varilla Corrugada Grado 60",
    "slug": "deacero-varilla-grado-60",
    "brand": "Deacero",
    "categories": [
      "Aceros y Refuerzos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/45"
  },
  {
    "id": 48,
    "name": "Deacero Malla Soldada para Concreto",
    "slug": "deacero-malla-soldada",
    "brand": "Deacero",
    "categories": [
      "Aceros y Refuerzos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/47"
  },
  {
    "id": 50,
    "name": "Deacero Malla Hexagonal Galvanizada",
    "slug": "deacero-malla-hexagonal",
    "brand": "Deacero",
    "categories": [
      "Aceros y Refuerzos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/49"
  },
  {
    "id": 52,
    "name": "Tinaco Rotoplas Plus+ Equipado 1,100 litros",
    "slug": "rotoplas-tinaco-plus-1100",
    "brand": "Rotoplas",
    "categories": [
      "Almacenamiento de Agua"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/51"
  },
  {
    "id": 54,
    "name": "Tinaco Rotoplas Plus+ Equipado 2,000 litros",
    "slug": "rotoplas-tinaco-plus-2000",
    "brand": "Rotoplas",
    "categories": [
      "Almacenamiento de Agua"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/53"
  },
  {
    "id": 56,
    "name": "Cisterna Rotoplas 1,200 litros",
    "slug": "rotoplas-cisterna-1200",
    "brand": "Rotoplas",
    "categories": [
      "Almacenamiento de Agua"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/55"
  },
  {
    "id": 58,
    "name": "Cisterna Rotoplas con Bomba Inteligente 1.2 HP 10,000 litros",
    "slug": "rotoplas-cisterna-bomba-inteligente",
    "brand": "Rotoplas",
    "categories": [
      "Almacenamiento de Agua"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/57"
  },
  {
    "id": 60,
    "name": "Crest Porcelanato 20 kg",
    "slug": "crest-porcelanato",
    "brand": "Crest",
    "categories": [
      "Adhesivos para Pisos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/59"
  },
  {
    "id": 62,
    "name": "Crest Total MP",
    "slug": "crest-total-mp",
    "brand": "Crest",
    "categories": [
      "Adhesivos para Pisos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/61"
  },
  {
    "id": 64,
    "name": "Crest Blanco Plus",
    "slug": "crest-blanco-plus",
    "brand": "Crest",
    "categories": [
      "Adhesivos para Pisos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/63"
  },
  {
    "id": 66,
    "name": "Crest Porcelánico Ultradelgado XXL 15 kg",
    "slug": "crest-porcelanico-ultradelgado-xxl",
    "brand": "Crest",
    "categories": [
      "Adhesivos para Pisos"
    ],
    "image_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/65"
  }
]

export const catalogSnapshotFilters: ProductFiltersResponse = {
  "brands": [
    {
      "id": 5,
      "name": "Cemix",
      "slug": "cemix",
      "logo_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/15"
    },
    {
      "id": 9,
      "name": "Crest",
      "slug": "crest",
      "logo_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/19"
    },
    {
      "id": 2,
      "name": "Cruz Azul",
      "slug": "cruz-azul",
      "logo_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/14"
    },
    {
      "id": 7,
      "name": "Deacero",
      "slug": "deacero",
      "logo_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/17"
    },
    {
      "id": 8,
      "name": "Rotoplas",
      "slug": "rotoplas",
      "logo_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/18"
    },
    {
      "id": 6,
      "name": "Sika",
      "slug": "sika",
      "logo_url": "https://api.johanlopezrey1.helioho.st/api/v1/media/16"
    }
  ],
  "categories": [
    {
      "id": 11,
      "name": "Aceros y Refuerzos",
      "slug": "aceros-y-refuerzos"
    },
    {
      "id": 12,
      "name": "Adhesivos para Pisos",
      "slug": "adhesivos-para-pisos"
    },
    {
      "id": 17,
      "name": "Aditivos para Concreto",
      "slug": "aditivos-para-concreto"
    },
    {
      "id": 16,
      "name": "Almacenamiento de Agua",
      "slug": "almacenamiento-de-agua"
    },
    {
      "id": 13,
      "name": "Boquillas y Juntas",
      "slug": "boquillas-y-juntas"
    },
    {
      "id": 10,
      "name": "Cementos y Morteros",
      "slug": "cementos-y-morteros"
    },
    {
      "id": 15,
      "name": "Estucos y Recubrimientos",
      "slug": "estucos-y-recubrimientos"
    },
    {
      "id": 14,
      "name": "Impermeabilizantes y Selladores",
      "slug": "impermeabilizantes-y-selladores"
    }
  ]
}

const localProductSlugs = new Set(catalogSnapshotProducts.map((product) => product.slug))

export function getLocalProductImage(slug: string): string | undefined {
  return localProductSlugs.has(slug) ? `/images/products/${slug}.webp` : undefined
}

const localBrandLogos: Record<string, string> = {
  'cruz-azul': '/images/brands/cruz-azul.webp',
  cemix: '/images/brands/cemix.webp',
  sika: '/images/brands/sika.svg',
  deacero: '/images/brands/deacero.svg',
  rotoplas: '/images/brands/rotoplas.svg',
  crest: '/images/brands/crest.svg',
  castel: '/images/brands/castel.webp',
}

export function getLocalBrandLogo(slug: string): string | undefined {
  return localBrandLogos[slug]
}

export interface SnapshotQuery {
  brandId?: number | null
  categoryId?: number | null
  search?: string
  page?: number
  perPage?: number
}

// Pure client-side filtering over the real catalog snapshot, so preview pages
// keep working filters, search and pagination even when CORS blocks API fetches.
export function queryCatalogSnapshot(
  query: SnapshotQuery
): { products: Product[]; total: number; totalPages: number; page: number } {
  const brandId = query.brandId ?? null
  const categoryId = query.categoryId ?? null

  const brandName = brandId
    ? catalogSnapshotFilters.brands.find((b) => b.id === brandId)?.name
    : null
  const categoryName = categoryId
    ? catalogSnapshotFilters.categories.find((c) => c.id === categoryId)?.name
    : null

  const term = (query.search ?? '').trim().toLowerCase()

  const filtered = catalogSnapshotProducts.filter((product) => {
    if (brandName && product.brand !== brandName) return false
    if (categoryName && !product.categories.includes(categoryName)) {
      return false
    }
    if (term && !product.name.toLowerCase().includes(term)) return false
    return true
  })

  const perPage = Math.max(1, query.perPage ?? 12)
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage))
  const page = Math.min(Math.max(1, query.page ?? 1), totalPages)
  const start = (page - 1) * perPage

  return {
    products: filtered.slice(start, start + perPage),
    total: filtered.length,
    totalPages: filtered.length === 0 ? 0 : totalPages,
    page,
  }
}
