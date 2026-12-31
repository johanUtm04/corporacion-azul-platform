import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  BRANCH_REGIONS,
  filterBranchesByRegion,
  getBranchRegionId,
  getRegionSummaries,
} from '../src/features/branches/branchRegions.ts'
import { branches } from '../src/features/branches/branches.ts'

test('every real branch maps to exactly one commercial region', () => {
  for (const branch of branches) {
    assert.notEqual(getBranchRegionId(branch.state), null, `Sin región para ${branch.state}`)
  }
})

test('region summaries partition all branches with no overlaps', () => {
  const summaries = getRegionSummaries(branches)
  assert.equal(summaries.length, BRANCH_REGIONS.length)
  assert.equal(summaries.length, 5)

  const sum = summaries.reduce((acc, item) => acc + item.count, 0)
  assert.equal(sum, branches.length)
  assert.equal(branches.length, 24)

  // Bajo de Figma are computed from real branches, never hardcoded placeholders.
  const byId = Object.fromEntries(summaries.map((s) => [s.id, s.count]))
  assert.deepEqual(byId, {
    occidente: 9,
    bajio: 8,
    centro: 3,
    sureste: 2,
    pacifico: 2,
  })
})

test('filterBranchesByRegion filters matching states and returns all on null', () => {
  const bajio = filterBranchesByRegion(branches, 'bajio')
  assert.equal(bajio.length, 8)
  assert.ok(bajio.every((b) => ['Guanajuato', 'Aguascalientes', 'Queretaro'].includes(b.state)))

  assert.equal(filterBranchesByRegion(branches, null).length, 24)
})
