export function getStateDisplayName(state: string): string {
  switch (state) {
    case 'Edomex':
      return 'Edo. de México'
    case 'Queretaro':
      return 'Querétaro'
    case 'Michoacan':
      return 'Michoacán'
    default:
      return state
  }
}

interface MarkerStyleInput {
  isSelected: boolean
  isHovered: boolean
}

export interface BranchMarkerStyle {
  radius: number
  color: string
  weight: number
  fillColor: string
  fillOpacity: number
}

export function getBranchMarkerStyle({
  isSelected,
  isHovered,
}: MarkerStyleInput): BranchMarkerStyle {
  if (isSelected) {
    return {
      radius: 11,
      color: '#c92f3b',
      weight: 3,
      fillColor: '#103b70',
      fillOpacity: 1,
    }
  }

  if (isHovered) {
    return {
      radius: 9.5,
      color: '#ffffff',
      weight: 2.5,
      fillColor: '#103b70',
      fillOpacity: 1,
    }
  }

  return {
    radius: 7,
    color: '#ffffff',
    weight: 2,
    fillColor: '#c92f3b',
    fillOpacity: 1,
  }
}

export function getScrollBehavior(prefersReducedMotion: boolean): 'auto' | 'smooth' {
  return prefersReducedMotion ? 'auto' : 'smooth'
}

interface ViewportPointBranch {
  lat: number
  lng: number
}

export function getViewportPositions(
  branches: ViewportPointBranch[],
  userLocation: ViewportPointBranch | null
): [number, number][] {
  const positions: [number, number][] = branches.map((branch) => [
    branch.lat,
    branch.lng,
  ])

  if (userLocation) {
    positions.push([userLocation.lat, userLocation.lng])
  }

  return positions
}

interface SummaryInput {
  filteredCount: number
  totalCount: number
  stateCount: number
  selectedState: string
  hasSearch: boolean
  userLocationActive: boolean
}

export function getBranchesSummary({
  filteredCount,
  totalCount,
  stateCount,
  selectedState,
  hasSearch,
  userLocationActive,
}: SummaryInput): string {
  if (userLocationActive) {
    return filteredCount === 1
      ? 'Mostrando la sucursal más cercana'
      : `Mostrando las ${filteredCount} sucursales más cercanas`
  }

  const noun =
    filteredCount === 1 ? 'sucursal encontrada' : 'sucursales encontradas'

  if (selectedState) {
    return `${filteredCount} ${noun} en ${getStateDisplayName(selectedState)}`
  }

  if (!hasSearch && filteredCount === totalCount) {
    return `${totalCount} sucursales en ${stateCount} estados`
  }

  return `${filteredCount} ${noun}`
}
