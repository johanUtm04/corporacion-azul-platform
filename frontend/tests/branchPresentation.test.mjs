import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getBranchesSummary,
  getScrollBehavior,
  getStateDisplayName,
  getBranchMarkerStyle,
  getViewportPositions,
} from '../src/features/branches/branchPresentation.ts'

test('formats state names with proper Spanish accents for display', () => {
  assert.equal(getStateDisplayName('Michoacan'), 'Michoacán')
  assert.equal(getStateDisplayName('Queretaro'), 'Querétaro')
  assert.equal(getStateDisplayName('Edomex'), 'Edo. de México')
  assert.equal(getStateDisplayName('Guanajuato'), 'Guanajuato')
})

test('describes default catalog summary with total branches and state count', () => {
  assert.equal(
    getBranchesSummary({
      filteredCount: 24,
      totalCount: 24,
      stateCount: 10,
      selectedState: '',
      hasSearch: false,
      userLocationActive: false,
    }),
    '24 sucursales en 10 estados'
  )
})

test('describes state-filtered summary with singular and plural nouns', () => {
  assert.equal(
    getBranchesSummary({
      filteredCount: 1,
      totalCount: 24,
      stateCount: 10,
      selectedState: 'Puebla',
      hasSearch: false,
      userLocationActive: false,
    }),
    '1 sucursal encontrada en Puebla'
  )
  assert.equal(
    getBranchesSummary({
      filteredCount: 6,
      totalCount: 24,
      stateCount: 10,
      selectedState: 'Guanajuato',
      hasSearch: false,
      userLocationActive: false,
    }),
    '6 sucursales encontradas en Guanajuato'
  )
})

test('prioritizes nearby summary when geolocation is active', () => {
  assert.equal(
    getBranchesSummary({
      filteredCount: 5,
      totalCount: 24,
      stateCount: 10,
      selectedState: '',
      hasSearch: false,
      userLocationActive: true,
    }),
    'Mostrando las 5 sucursales más cercanas'
  )
})

test('marker styles differentiate default, hovered and selected branches', () => {
  const normal = getBranchMarkerStyle({ isSelected: false, isHovered: false })
  const hovered = getBranchMarkerStyle({ isSelected: false, isHovered: true })
  const selected = getBranchMarkerStyle({ isSelected: true, isHovered: false })

  assert.equal(normal.radius, 7)
  assert.equal(normal.fillColor, '#c92f3b')
  assert.equal(hovered.fillColor, '#103b70')
  assert.ok(hovered.radius > normal.radius)
  assert.equal(selected.fillColor, '#103b70')
  assert.equal(selected.color, '#c92f3b')
  assert.ok(selected.radius > hovered.radius)
})

test('scroll behavior respects reduced motion preference', () => {
  assert.equal(getScrollBehavior(false), 'smooth')
  assert.equal(getScrollBehavior(true), 'auto')
})

test('viewport positions include user GPS location without mutating branch list', () => {
  const branches = [{ lat: 20.9, lng: -101.4 }]
  const userLocation = { lat: 20.1, lng: -101.7 }

  const positions = getViewportPositions(branches, userLocation)
  assert.deepEqual(positions, [
    [20.9, -101.4],
    [20.1, -101.7],
  ])
  assert.equal(branches.length, 1)

  assert.deepEqual(getViewportPositions(branches, null), [[20.9, -101.4]])
  assert.deepEqual(getViewportPositions([], null), [])
})
