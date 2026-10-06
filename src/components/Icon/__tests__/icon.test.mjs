// Sprite-contract tests. Run: node --test src/components/Icon/__tests__
// No deps (Node built-in test runner); no DOM needed.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { ICON_NAMES, DIRECTIONAL } from '../names.js'

const here = dirname(fileURLToPath(import.meta.url))
const sprite = readFileSync(join(here, '../../../../public/icons/sprite.svg'), 'utf8')
const spriteIds = [...sprite.matchAll(/id="icon-([\w-]+)"/g)].map(m => m[1])

test('every ICON_NAMES entry has a matching <symbol> in the sprite', () => {
  for (const name of ICON_NAMES) {
    assert.ok(spriteIds.includes(name), `missing sprite symbol for "${name}"`)
  }
})

test('sprite has no symbols absent from ICON_NAMES (no orphans)', () => {
  for (const id of spriteIds) {
    assert.ok(ICON_NAMES.includes(id), `sprite symbol "${id}" not registered in ICON_NAMES`)
  }
})

test('DIRECTIONAL is a subset of ICON_NAMES', () => {
  for (const name of DIRECTIONAL) {
    assert.ok(ICON_NAMES.includes(name), `directional "${name}" not in ICON_NAMES`)
  }
})

test('no duplicate sprite ids', () => {
  assert.equal(new Set(spriteIds).size, spriteIds.length)
})
