import { test } from 'node:test'
import assert from 'node:assert/strict'
import { projectCoordinates } from '../src/features/branches/mexicoMapProjection.ts'
import { MEXICO_MAP_HEIGHT, MEXICO_MAP_WIDTH } from '../src/features/branches/mexicoMapData.ts'

test('projects Mexican interior coordinates inside the SVG viewBox', () => {
  const leon = projectCoordinates(-101.686, 21.062)
  assert.ok(leon.x > 0 && leon.x < MEXICO_MAP_WIDTH)
  assert.ok(leon.y > 0 && leon.y < MEXICO_MAP_HEIGHT)
})

test('moves west when longitude decreases and north when latitude increases', () => {
  const origin = projectCoordinates(-100, 20)
  const west = projectCoordinates(-102, 20)
  const north = projectCoordinates(-100, 22)

  assert.ok(west.x < origin.x)
  assert.ok(north.y < origin.y)
})
