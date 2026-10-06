// Run: node --test src/components/ScoreBadge/__tests__
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { badgeMeta, formatScore, VARIANTS } from '../scorebadge.js'

test('variant meta resolves coin/star and falls back to coin', () => {
  assert.equal(badgeMeta('coin').icon, 'coin')
  assert.equal(badgeMeta('star').icon, 'star')
  assert.equal(badgeMeta('star').color, 'var(--star-color)')
  assert.equal(badgeMeta('nonsense').icon, 'coin')
  assert.equal(badgeMeta(undefined), VARIANTS.coin)
})

test('formatScore uses Western numerals + grouping (§1.4.3)', () => {
  assert.equal(formatScore(0), '0')
  assert.equal(formatScore(35), '35')
  assert.equal(formatScore(1234), '1,234')
})

test('formatScore coerces junk to 0', () => {
  assert.equal(formatScore(undefined), '0')
  assert.equal(formatScore('x'), '0')
  assert.equal(formatScore(NaN), '0')
})

test('Western digits even if value is a numeric string', () => {
  assert.equal(formatScore('80'), '80')
  // Output must be ASCII 0-9 only (no Arabic-Indic), regardless of runtime locale
  assert.match(formatScore(1000), /^[0-9,]+$/)
})
