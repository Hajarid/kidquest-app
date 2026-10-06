// Run: node --test src/components/EmptyState/__tests__
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveTone, TONES } from '../emptystate.js'

test('known tones pass through', () => {
  assert.equal(resolveTone('default'), 'default')
  assert.equal(resolveTone('celebrate'), 'celebrate')
})

test('unknown/empty tone falls back to default', () => {
  assert.equal(resolveTone('whatever'), 'default')
  assert.equal(resolveTone(undefined), 'default')
})

test('TONES are unique', () => {
  assert.equal(new Set(TONES).size, TONES.length)
})
