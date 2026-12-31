import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  getAvailableBrandSpecialties,
  getBrandSpecialty,
} from '../src/features/brands/brandSpecialties.ts'

test('maps known WP brand slugs to their Figma specialties', () => {
  assert.equal(getBrandSpecialty('cruz-azul'), 'Obra Negra y Estructural')
  assert.equal(getBrandSpecialty('cemix'), 'Acabados y Adhesivos')
  assert.equal(getBrandSpecialty('crest'), 'Acabados y Adhesivos')
  assert.equal(getBrandSpecialty('sika'), 'Químicos y Protección')
  assert.equal(getBrandSpecialty('deacero'), 'Acero y Refuerzo')
  assert.equal(getBrandSpecialty('rotoplas'), 'Almacenamiento de Agua')
})

test('getAvailableBrandSpecialties returns unique specialties in stable order', () => {
  const list = getAvailableBrandSpecialties(['sika', 'cruz-azul', 'cemix', 'crest', 'deacero', 'rotoplas'])
  assert.deepEqual(list, [
    'Obra Negra y Estructural',
    'Acabados y Adhesivos',
    'Químicos y Protección',
    'Acero y Refuerzo',
    'Almacenamiento de Agua',
  ])
})
