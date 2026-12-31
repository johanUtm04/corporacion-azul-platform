export interface BranchRegion {
  id: string
  label: string
  states: readonly string[]
  mapKeys: readonly string[]
}

// Commercial regions covering the 5 macro-regions shown in the corporate Figma mockup.
// Every branch in branches.ts maps to exactly one region; counts are always computed live.
export const BRANCH_REGIONS: readonly BranchRegion[] = [
  {
    id: 'occidente',
    label: 'Occidente',
    states: ['Jalisco', 'Michoacan'],
    mapKeys: ['jalisco', 'michoacan'],
  },
  {
    id: 'bajio',
    label: 'Bajío',
    states: ['Guanajuato', 'Aguascalientes', 'Queretaro'],
    mapKeys: ['guanajuato', 'aguascalientes', 'queretaro'],
  },
  {
    id: 'centro',
    label: 'Centro',
    states: ['Edomex', 'Puebla'],
    mapKeys: ['edomex', 'puebla'],
  },
  {
    id: 'sureste',
    label: 'Sureste',
    states: ['Veracruz'],
    mapKeys: ['veracruz'],
  },
  {
    id: 'pacifico',
    label: 'Pacífico',
    states: ['Colima', 'Nayarit'],
    mapKeys: ['colima', 'nayarit'],
  },
]

export interface RegionSummary {
  id: string
  label: string
  count: number
  mapKeys: readonly string[]
}

export function getBranchRegionId(state: string): string | null {
  const region = BRANCH_REGIONS.find((item) =>
    item.states.includes(state)
  )
  return region ? region.id : null
}

export function filterBranchesByRegion<T extends { state: string }>(
  items: readonly T[],
  regionId: string | null
): T[] {
  if (!regionId) return [...items]

  const region = BRANCH_REGIONS.find((item) => item.id === regionId)
  if (!region) return [...items]

  return items.filter((item) => region.states.includes(item.state))
}

export function getRegionSummaries<T extends { state: string }>(
  items: readonly T[]
): RegionSummary[] {
  return BRANCH_REGIONS.map((region) => ({
    id: region.id,
    label: region.label,
    mapKeys: region.mapKeys,
    count: items.filter((item) =>
      region.states.includes(item.state)
    ).length,
  }))
}

export function getBranchStateMapKey(state: string): string {
  return state
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
}
