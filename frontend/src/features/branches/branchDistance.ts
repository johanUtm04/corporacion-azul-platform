export interface GeoPoint {
  lat: number
  lng: number
}

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function distanceKm(origin: GeoPoint, target: GeoPoint): number {
  const toRadians = (value: number) => (value * Math.PI) / 180

  const latDifference = toRadians(target.lat - origin.lat)
  const lngDifference = toRadians(target.lng - origin.lng)

  const a =
    Math.sin(latDifference / 2) ** 2 +
    Math.cos(toRadians(origin.lat)) *
      Math.cos(toRadians(target.lat)) *
      Math.sin(lngDifference / 2) ** 2

  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function getNearestItems<T extends GeoPoint>(
  origin: GeoPoint,
  items: readonly T[],
  limit = 5
): T[] {
  return [...items]
    .sort((a, b) => distanceKm(origin, a) - distanceKm(origin, b))
    .slice(0, limit)
}
