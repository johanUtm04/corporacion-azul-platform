import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getPaginationTokens } from '../src/features/products/paginationUtils.ts'

test('returns all pages when totalPages is small', () => {
  assert.deepEqual(getPaginationTokens(1, 5), [1, 2, 3, 4, 5])
  assert.deepEqual(getPaginationTokens(7, 7), [1, 2, 3, 4, 5, 6, 7])
})

test('returns an empty list when there are no pages', () => {
  assert.deepEqual(getPaginationTokens(1, 0), [])
})

test('inserts ellipsis around current page window on many pages', () => {
  const tokens = getPaginationTokens(10, 20)
  assert.deepEqual(tokens, [1, 'ellipsis', 9, 10, 11, 'ellipsis', 20])
})

test('clamps window near the start and near the end without duplicates', () => {
  assert.deepEqual(getPaginationTokens(2, 20), [1, 2, 3, 4, 5, 'ellipsis', 20])
  assert.deepEqual(getPaginationTokens(19, 20), [1, 'ellipsis', 16, 17, 18, 19, 20])
})
