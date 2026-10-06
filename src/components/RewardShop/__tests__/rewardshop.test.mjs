// Run: node --test src/components/RewardShop/__tests__
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitRewards, gapToAfford } from '../rewardshop.js'

const rewards = [
  { id: 1, cost: 10 }, { id: 2, cost: 25 }, { id: 3, cost: 50 }, { id: 4, cost: 120 },
]

test('splits affordable vs saving by balance, cheapest first', () => {
  const { affordable, saving } = splitRewards(rewards, 30)
  assert.deepEqual(affordable.map(r => r.id), [1, 2])
  assert.deepEqual(saving.map(r => r.id), [3, 4])
})

test('almost-there = closest locked reward within 20% of its cost', () => {
  // balance 45: reward 50 has gap 5 (<= 50*0.2=10) → almost; reward 120 gap 75 (>24) no
  assert.equal(splitRewards(rewards, 45).almost?.id, 3)
  // balance 30: cheapest locked is 50, gap 20 > 10 → no almost
  assert.equal(splitRewards(rewards, 30).almost, null)
})

test('everything affordable → no saving, no almost', () => {
  const r = splitRewards(rewards, 999)
  assert.equal(r.saving.length, 0)
  assert.equal(r.almost, null)
})

test('gapToAfford never negative', () => {
  assert.equal(gapToAfford(50, 30), 20)
  assert.equal(gapToAfford(10, 50), 0)
})
