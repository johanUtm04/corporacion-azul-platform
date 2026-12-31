// Linear map projection matching mexicoMapData.ts (cos(23.5 deg) longitude correction).

export interface ProjectedPoint {
  x: number
  y: number
}

const COS_LAT = Math.cos((23.5 * Math.PI) / 180)
// Original unshifted extent derived from the raw projection bounds (Mexican mainland + islands).
const ORIGIN = {"minX":-108.54914927,"minY":-32.71862601}
const SCALE_K = 34.0335366811
const PAD = 6

export function projectCoordinates(lng: number, lat: number): ProjectedPoint {
  const x = (lng * COS_LAT - ORIGIN.minX) * SCALE_K + PAD
  const y = (-lat - ORIGIN.minY) * SCALE_K + PAD
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  }
}

