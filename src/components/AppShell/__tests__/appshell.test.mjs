// Run: node --test src/components/AppShell/__tests__
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveTheme, THEMES } from '../appshell.js'

test('known themes resolve to a data-theme value', () => {
  assert.equal(resolveTheme('realm'), 'realm')
  assert.equal(resolveTheme('sky'), 'sky')
  assert.equal(resolveTheme('command'), 'command')
})

test('unknown/absent theme returns null (inherit from ancestor)', () => {
  assert.equal(resolveTheme('minecraft'), null)   // legacy DB value is NOT a shell theme id
  assert.equal(resolveTheme(undefined), null)
  assert.equal(resolveTheme(''), null)
})

test('THEMES are unique', () => {
  assert.equal(new Set(THEMES).size, THEMES.length)
})
