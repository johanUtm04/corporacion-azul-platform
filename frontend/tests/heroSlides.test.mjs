import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HERO_SLIDES, getNextSlideIndex } from '../src/features/corporate/heroSlides.ts'

test('wraps forward from last slide to first slide', () => {
  assert.equal(getNextSlideIndex(3, 4, 1), 0)
})

test('wraps backward from first slide to last slide', () => {
  assert.equal(getNextSlideIndex(0, 4, -1), 3)
})

test('advances normally within range', () => {
  assert.equal(getNextSlideIndex(1, 4, 1), 2)
})

test('handles multi-step modulo safely (positive and negative)', () => {
  assert.equal(getNextSlideIndex(2, 4, 5), 3)
  assert.equal(getNextSlideIndex(0, 4, -5), 3)
})

test('returns 0 safely for single or empty collections and slides have local paths and alt text', () => {
  assert.equal(getNextSlideIndex(0, 1, 1), 0)
  assert.equal(getNextSlideIndex(0, 0, 1), 0)
  assert.equal(HERO_SLIDES.length, 4)
  for (const slide of HERO_SLIDES) {
    assert.match(slide.src, /^\/images\/hero\/.+\.webp$/)
    assert.ok(slide.alt.length > 10)
    assert.ok(slide.label.length > 3)
  }
})
