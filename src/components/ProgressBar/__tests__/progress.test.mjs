// Run: node --test src/components/ProgressBar/__tests__
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { progressPercent } from '../progress.js'

test('partway is proportional', () => {
  assert.equal(progressPercent(12, 100), 12)
  assert.equal(progressPercent(1, 4), 25)
})

test('clamps below 0 and above max', () => {
  assert.equal(progressPercent(-5, 100), 0)
  assert.equal(progressPercent(150, 100), 100)
})

test('endpoints', () => {
  assert.equal(progressPercent(0, 100), 0)
  assert.equal(progressPercent(100, 100), 100)
})

test('guards bad max (0, negative, NaN) → 0, never divide-by-zero', () => {
  assert.equal(progressPercent(5, 0), 0)
  assert.equal(progressPercent(5, -10), 0)
  assert.equal(progressPercent(5, NaN), 0)
})

test('coerces non-numeric value to 0', () => {
  assert.equal(progressPercent(undefined, 100), 0)
  assert.equal(progressPercent('abc', 100), 0)
})
