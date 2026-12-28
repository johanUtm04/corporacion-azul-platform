import test from 'node:test'
import assert from 'node:assert/strict'
import { getBrandInitials, shouldElevateHeader } from '../src/lib/visualPolish.ts'

test('brand initials build 2-letter monograms for single and multi-word names', () => {
  assert.equal(getBrandInitials('Cruz Azul'), 'CA')
  assert.equal(getBrandInitials('CEMIX'), 'CE')
  assert.equal(getBrandInitials('Sika'), 'SI')
  assert.equal(getBrandInitials('DEACERO'), 'DE')
  assert.equal(getBrandInitials('  Cruz   Azul  '), 'CA')
})

test('brand initials handle short or empty strings safely', () => {
  assert.equal(getBrandInitials('A'), 'A')
  assert.equal(getBrandInitials(''), '?')
  assert.equal(getBrandInitials('   '), '?')
})

test('header elevation activates only after scrolling past threshold', () => {
  assert.equal(shouldElevateHeader(0), false)
  assert.equal(shouldElevateHeader(12), false)
  assert.equal(shouldElevateHeader(13), true)
  assert.equal(shouldElevateHeader(800), true)
  assert.equal(shouldElevateHeader(NaN), false)
})
