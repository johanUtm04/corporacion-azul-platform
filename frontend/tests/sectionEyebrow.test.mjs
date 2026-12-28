import test from 'node:test'
import assert from 'node:assert/strict'
import { shouldAnimateEyebrowLine } from '../src/components/ui/SectionEyebrow/sectionEyebrowMotion.ts'

test('animates eyebrow underline when motion is allowed and IntersectionObserver exists', () => {
  assert.equal(shouldAnimateEyebrowLine(false, true), true)
})

test('keeps eyebrow underline statically visible when reduced motion is preferred', () => {
  assert.equal(shouldAnimateEyebrowLine(true, true), false)
})

test('keeps eyebrow underline statically visible without IntersectionObserver support', () => {
  assert.equal(shouldAnimateEyebrowLine(false, false), false)
  assert.equal(shouldAnimateEyebrowLine(true, false), false)
})
