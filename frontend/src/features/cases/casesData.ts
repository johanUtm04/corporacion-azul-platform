export interface CaseStudy {
  id: string
  sector: string
  title: string
  image: string
  imageAlt: string
  reto: string
  solucion: string
  categoryIds: number[]
}

// Representative sector-based cases built with corporate photography and real
// catalog category links, following the Figma structure.
// TODO: Replace descriptions/photos with documented corporate project names once supplied by marketing.
export const caseStudies: readonly CaseStudy[] = [
  {
    id: 'proyecto-industrial',
    sector: 'Proyecto industrial',
    title: 'Soluciones para un proyecto de gran escala',
    image: '/images/projects/civil-infrastructure.webp',
    imageAlt: 'Obra civil e industrial de gran escala en construcción',
    reto: 'Coordinar materiales y atención para distintas etapas de una operación.',
    solucion:
      'Integración de productos, seguimiento y atención durante el desarrollo.',
    categoryIds: [10, 11, 14],
  },
  {
    id: 'obra-civil-estructuras',
    sector: 'Obra civil y estructuras',
    title: 'Abasto continuo para cimentación y armado',
    image: '/images/hero/construction-project.webp',
    imageAlt: 'Estructura de concreto reforzado en construcción',
    reto: 'Mantener el suministro oportuno de cemento, acero y refuerzos en varios frentes de trabajo.',
    solucion:
      'Entregas coordinadas desde la red de sucursales y seguimiento puntual a cada etapa del proyecto.',
    categoryIds: [10, 11],
  },
  {
    id: 'acabados-residenciales-comerciales',
    sector: 'Acabados residenciales',
    title: 'Revestimientos y adhesivos de alto rendimiento',
    image: '/images/projects/commercial-building.webp',
    imageAlt: 'Fachada de edificio comercial contemporáneo',
    reto: 'Seleccionar adhesivos y recubrimientos adecuados para piezas porcelánicas y acabados exigentes.',
    solucion:
      'Asesoría técnica para elegir pegazulejos, estucos y boquillas según el sustrato y la exposición.',
    categoryIds: [12, 15, 13],
  },
  {
    id: 'impermeabilizacion-proteccion',
    sector: 'Impermeabilización y protección',
    title: 'Protección duradera para techos y estructuras',
    image: '/images/projects/roofing-waterproofing.webp',
    imageAlt: 'Trabajador aplicando impermeabilización y cubierta en un techo',
    reto: 'Reducir filtraciones y deterioro por intemperie en cubiertas y elementos expuestos.',
    solucion:
      'Integración de impermeabilizantes acrílicos, selladores y aditivos de marcas especializadas.',
    categoryIds: [14, 17],
  },
  {
    id: 'almacenamiento-agua',
    sector: 'Infraestructura hidráulica',
    title: 'Almacenamiento de agua para obra y comunidad',
    image: '/images/hero/distribution-plant.webp',
    imageAlt: 'Planta de distribución de materiales de construcción',
    reto: 'Abastecer tinacos y cisternas de distintas capacidades en proyectos con tiempos ajustados.',
    solucion:
      'Disponibilidad en nuestra red de sucursales y asesoría para elegir capacidad y equipamiento.',
    categoryIds: [16],
  },
  {
    id: 'suministro-ferretero-obra',
    sector: 'Suministro de obra y ferretería',
    title: 'Abasto coordinado sin detener la construcción',
    image: '/images/contact-cta-bg.webp',
    imageAlt: 'Trabajos de obra con maquinaria pesada',
    reto: 'Resolver requerimientos de materiales complementarios sin retrasos en las labores diarias.',
    solucion:
      'Surtido coordinado desde la sucursal más cercana con atención directa del equipo comercial.',
    categoryIds: [10, 11],
  },
]
