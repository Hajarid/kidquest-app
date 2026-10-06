// Run: node --test src/components/QuestCard/__tests__
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveState, QUEST_STATES } from '../questcard.js'

test('API status maps to the right visual state', () => {
  assert.equal(resolveState('pending'), 'pending')
  assert.equal(resolveState('done'), 'submitted')   // awaiting parent approval
  assert.equal(resolveState('approved'), 'approved')
  assert.equal(resolveState('locked'), 'locked')
})

test('unknown/missing status defaults to pending', () => {
  assert.equal(resolveState(undefined), 'pending')
  assert.equal(resolveState('weird'), 'pending')
})

test('all four states are declared', () => {
  assert.deepEqual([...QUEST_STATES].sort(), ['approved', 'locked', 'pending', 'submitted'])
})
