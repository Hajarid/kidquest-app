const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const express = require('express')
const jwt = require('jsonwebtoken')
const { validateRule, ruleChange } = require('../playrule-policy.cjs')

test('rule validation rejects arbitrary values and invalid recovery', () => {
  const valid = { title: 'Ich helfe anderen.', effect: 5, makeItRight: false, recoverAmount: 0 }
  assert.equal(validateRule(valid), null)
  for (const patch of [{ title: ' ' }, { effect: 0 }, { effect: 1.5 }, { effect: 1001 }, { makeItRight: true }, { recoverAmount: -1 }, { recoverAmount: 6 }]) {
    assert.ok(validateRule({ ...valid, ...patch }))
  }
  assert.equal(validateRule({ ...valid, effect: -5, makeItRight: true, recoverAmount: 0 }), null)
})
test('recovery never creates coins beyond the actual deduction and respects zero', () => {
  assert.deepEqual(ruleChange(2, -10, 5), { before: 2, after: 0, actual: -2, recovery: 2 })
  assert.equal(ruleChange(0, -10, 5).recovery, 0)
  assert.equal(ruleChange(20, -10, 0).recovery, 0)
  assert.equal(ruleChange(20, 5, 0).after, 25)
})

// Exercise real Express routes and JWT guards against a controlled DB adapter.
// No real accounts or database are used by this suite.
let queryHandler = async () => ({ rows: [], rowCount: 0 })
const db = {
  query: async (sql, args) => sql.includes('SELECT approved, is_admin')
    ? { rows: [{ approved: true, is_admin: false }] } : queryHandler(sql, args),
  connect: async () => ({ query: (sql, args) => queryHandler(sql, args), release() {} }),
}
require.cache[require.resolve('../db')] = { exports: db }
process.env.JWT_SECRET = 'test-only-secret-for-playrule-route-checks'
let server, base
before(async () => {
  const app = express()
  app.use(express.json())
  app.use('/playrules', require('../routes/playrules'))
  app.use('/coins', require('../routes/coins'))
  await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve) })
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => new Promise(resolve => server.close(resolve)))
async function request(path, role = 'child', body) {
  const token = jwt.sign(role === 'child' ? { userId: 7, childId: 11 } : { userId: 7 }, process.env.JWT_SECRET)
  return fetch(base + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body) })
}
test('legacy manual coin changes are blocked, including for parents', async () => {
  for (const path of ['/coins/adjust', '/coins/set']) {
    assert.equal((await request(path, 'parent', { childId: 11, amount: 5, value: 5 })).status, 409)
    assert.equal((await request(path, 'child', {})).status, 403)
  }
})
test('children cannot create or apply rules', async () => {
  assert.equal((await request('/playrules', 'child', {})).status, 403)
  assert.equal((await request('/playrules/1/apply', 'child', { childId: 11 })).status, 403)
})
test('inbox ignores requested sibling and uses token child and family', async () => {
  queryHandler = async (sql, args) => {
    assert.deepEqual(args, [11, 7])
    if (sql.includes('FROM children')) return { rows: [{ id: 11, coins: 3 }] }
    if (sql.includes('COUNT')) return { rows: [{ count: 1 }] }
    assert.match(sql, /child_id = \$1 AND user_id = \$2/)
    return { rows: [{ id: 9, details: { effect: 3 } }] }
  }
  const response = await request('/playrules/inbox?childId=99')
  assert.equal(response.status, 200)
  assert.equal((await response.json()).unread, 1)
  assert.equal((await request('/playrules/inbox', 'parent')).status, 403)
})
test('acknowledgement is scoped to child and family and rejects other events', async () => {
  queryHandler = async (sql, args) => {
    assert.deepEqual(args, ['99', 11, 7])
    assert.match(sql, /child_id = \$2 AND user_id = \$3/)
    return { rowCount: 0 }
  }
  assert.equal((await request('/playrules/inbox/99/read', 'child', {})).status, 404)
})
test('application transaction logs actual deduction and capped recovery', async () => {
  const commands = []
  queryHandler = async (sql, args) => {
    commands.push(sql)
    if (sql.includes('FROM playrules')) return { rows: [{ id: 1, title: 'Spielzeit', effect: -10, make_it_right: true, recover_amount: 5 }] }
    if (sql.includes('FOR UPDATE')) { assert.deepEqual(args, [11, 7]); return { rows: [{ id: 11, coins: 2 }] } }
    if (sql.startsWith('UPDATE children')) return { rows: [{ coins: 0, total_earned: 20 }] }
    if (sql.includes('INSERT INTO repairs')) { assert.equal(args[3], 2); assert.equal(args[4], 2); return { rows: [{ id: 8 }] } }
    if (sql.includes('INSERT INTO activity_log')) {
      assert.equal(args[3].effect, -2); assert.equal(args[3].before, 2); assert.equal(args[3].after, 0)
      assert.equal(args[3].ruleTitle, 'Spielzeit'); assert.equal(args[3].repairId, 8)
    }
    return { rows: [] }
  }
  assert.equal((await request('/playrules/1/apply', 'parent', { childId: 11 })).status, 200)
  assert.equal(commands[0], 'BEGIN'); assert.equal(commands.at(-1), 'COMMIT')
})
test('unknown family rule rolls back without changing a child balance', async () => {
  const commands = []
  queryHandler = async sql => { commands.push(sql); return { rows: [] } }
  assert.equal((await request('/playrules/99/apply', 'parent', { childId: 11 })).status, 404)
  assert.equal(commands.at(-1), 'ROLLBACK')
  assert.ok(!commands.some(sql => sql.startsWith('UPDATE children')))
})
