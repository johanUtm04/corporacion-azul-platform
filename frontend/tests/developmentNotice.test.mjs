import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEV_NOTICE_STORAGE_KEY,
  markDevelopmentNoticeDismissed,
  shouldShowDevelopmentNotice,
} from '../src/features/corporate/developmentNotice.ts'

function createMemoryStore() {
  const data = new Map()
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      data.set(key, String(value))
    },
  }
}

test('shows notice on a fresh session with empty storage', () => {
  assert.equal(shouldShowDevelopmentNotice(createMemoryStore()), true)
})

test('does not show notice again in the same session once dismissed', () => {
  const store = createMemoryStore()
  markDevelopmentNoticeDismissed(store)
  assert.equal(store.getItem(DEV_NOTICE_STORAGE_KEY), '1')
  assert.equal(shouldShowDevelopmentNotice(store), false)
})

test('a different session storage (new tab/session) still shows notice', () => {
  const firstTab = createMemoryStore()
  const secondTab = createMemoryStore()
  markDevelopmentNoticeDismissed(firstTab)

  assert.equal(shouldShowDevelopmentNotice(firstTab), false)
  assert.equal(shouldShowDevelopmentNotice(secondTab), true)
})

test('handles unavailable storage safely without throwing', () => {
  assert.equal(shouldShowDevelopmentNotice(null), true)
  assert.equal(shouldShowDevelopmentNotice(undefined), true)
  assert.doesNotThrow(() => markDevelopmentNoticeDismissed(null))
})

test('survives storage getItem/setItem security exceptions', () => {
  const throwingStore = {
    getItem: () => {
      throw new Error('Storage blocked')
    },
    setItem: () => {
      throw new Error('Storage blocked')
    },
  }

  assert.equal(shouldShowDevelopmentNotice(throwingStore), true)
  assert.doesNotThrow(() => markDevelopmentNoticeDismissed(throwingStore))
})
