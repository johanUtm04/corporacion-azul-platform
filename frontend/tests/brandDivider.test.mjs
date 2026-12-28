import test from 'node:test'
import assert from 'node:assert/strict'
import { shouldAnimateBrandDivider } from '../src/components/ui/BrandDivider/brandDividerMotion.ts'

test('animates when motion is allowed and IntersectionObserver is supported', () => {
  assert.equal(shouldAnimateBrandDivider(false, true), true)
})

test('never hides bars before animation when reduced motion is enabled', () => {
  assert.equal(shouldAnimateBrandDivider(true, true), false)
})

test('falls back to static visible bars without IntersectionObserver', () => {
  assert.equal(shouldAnimateBrandDivider(false, false), false)
  assert.equal(shouldAnimateBrandDivider(true, false), false)
})
