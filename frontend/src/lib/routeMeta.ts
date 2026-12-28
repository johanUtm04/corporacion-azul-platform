const BASE_TITLE = 'Corporación Azul'

const PAGE_TITLES: Readonly<Record<string, string>> = {
  '/': BASE_TITLE,
  '/productos': 'Productos',
  '/marcas': 'Marcas',
  '/sucursales': 'Sucursales',
  '/casos-de-exito': 'Casos de éxito',
  '/nosotros': 'Nosotros',
  '/contacto': 'Contacto',
}

// Legacy WordPress slugs from corporacionazul.com.mx mapped to new routes.
export const LEGACY_ROUTE_REDIRECTS: Readonly<Record<string, string>> = {
  '/contacto-page': '/contacto',
  '/nosotros-page': '/nosotros',
  '/productos-page': '/productos',
  '/obra-negra-page': '/productos',
  '/productos_ferreteria-page': '/productos',
  '/productos_instalaciones-page': '/productos',
}

export function normalizeRoutePath(pathname: string): string {
  if (!pathname) return '/'
  const lower = pathname.toLowerCase()
  if (lower.length > 1 && lower.endsWith('/')) return lower.slice(0, -1)
  return lower || '/'
}

export function getPageTitle(pathname: string): string {
  const normalized = normalizeRoutePath(pathname)

  if (normalized === '/') return BASE_TITLE

  const pageLabel = PAGE_TITLES[normalized]
  if (!pageLabel) return `Página no encontrada | ${BASE_TITLE}`

  return `${pageLabel} | ${BASE_TITLE}`
}

export function getLegacyRedirectTarget(pathname: string): string | null {
  const normalized = normalizeRoutePath(pathname)
  return LEGACY_ROUTE_REDIRECTS[normalized] ?? null
}

export function buildRedirectTarget(to: string, search: string): string {
  return search ? `${to}${search}` : to
}
