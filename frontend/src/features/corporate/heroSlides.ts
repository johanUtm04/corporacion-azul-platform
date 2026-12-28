export interface HeroSlide {
  src: string
  alt: string
  label: string
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    src: '/images/hero/distribution-plant.webp',
    alt: 'Planta de distribución de Cemento Cruz Azul de Corporación Azul con silos y unidades de transporte',
    label: 'Planta de distribución',
  },
  {
    src: '/images/hero/construction-project.webp',
    alt: 'Edificación en construcción suministrada por las sucursales de Corporación Azul',
    label: 'Obra a gran escala',
  },
  {
    src: '/images/hero/site-supervisor.webp',
    alt: 'Supervisor de obra con casco y chaleco de seguridad en estructura de concreto',
    label: 'Supervisión de obra',
  },
  {
    src: '/images/hero/team-specialists.webp',
    alt: 'Equipo de especialistas de Corporación Azul con playeras de Cemento Cruz Azul',
    label: 'Equipo de especialistas',
  },
]

/**
 * Wrap-around slide index. Positive `step` advances forward, negative goes back.
 * Returns 0 safely when total is 0 or 1.
 */
export function getNextSlideIndex(current: number, total: number, step: number): number {
  if (total <= 1) return 0
  const next = (current + step) % total
  return next < 0 ? next + total : next
}
