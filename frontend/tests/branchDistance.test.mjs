import { test } from 'node:test'
import assert from 'node:assert/strict'
import { distanceKm, getNearestItems, normalizeText } from '../src/features/branches/branchDistance.ts'

test('normalizeText strips accents and lowercases', () => {
  assert.equal(normalizeText('  Penjámo y Querétaro '), '  penjamo y queretaro ')
})

test('distanceKm returns 0 for the same point and positive for distinct points', () => {
  const leon = { lat: 21.125, lng: -101.675 }
  assert.equal(distanceKm(leon, leon), 0)
  const queretaro = { lat: 20.588, lng: -100.39 }
  const d = distanceKm(leon, queretaro)
  assert.ok(d > 100 && d < 200)
})

test('getNearestItems sorts by proximity and respects the limit without mutating input', () => {
  const origin = { lat: 0, lng: 0 }
  const items = [
    { id: 'far', lat: 0, lng: 30 },
    { id: 'near', lat: 0, lng: 1 },
    { id: 'mid', lat: 0, lng: 10 },
  ]
  const nearest = getNearestItems(origin, items, 2)
  assert.deepEqual(nearest.map((i) => i.id), ['near', 'mid'])
  assert.equal(items[0].id, 'far')
})
