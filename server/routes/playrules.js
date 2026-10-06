const express = require('express')
const db = require('../db')
const { requireAuth, requireParent, requireApproved } = require('../middleware/auth')

const { validateRule, ruleChange } = require('../playrule-policy.cjs')
const router = express.Router()
router.use(requireAuth)
router.use(requireApproved)

// Child-only inbox, scoped to both the family and the signed-in child.
router.get('/inbox', async (req, res) => {
  if (!req.isChild) return res.status(403).json({ error: 'Child access required' })
  try {
    const child = await db.query('SELECT id, coins, total_earned, hearts FROM children WHERE id = $1 AND user_id = $2', [req.childId, req.userId])
    if (!child.rows[0]) return res.status(404).json({ error: 'Child not found' })
    const events = await db.query(`SELECT id, type, details, created_at FROM activity_log
      WHERE child_id = $1 AND user_id = $2 AND type IN ('playrule_applied', 'repair_resolved')
      ORDER BY (details->>'childReadAt' IS NULL) DESC, created_at DESC, id DESC LIMIT 200`, [req.childId, req.userId])
    const count = await db.query(`SELECT COUNT(*)::int AS count FROM activity_log
      WHERE child_id = $1 AND user_id = $2 AND type IN ('playrule_applied', 'repair_resolved')
      AND details->>'childReadAt' IS NULL`, [req.childId, req.userId])
    res.json({ events: events.rows, unread: count.rows[0].count, child: child.rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Mitteilungen konnten nicht geladen werden.' })
  }
})

router.post('/inbox/:id/read', async (req, res) => {
  if (!req.isChild) return res.status(403).json({ error: 'Child access required' })
  try {
    const result = await db.query(`UPDATE activity_log
      SET details = COALESCE(details, '{}'::jsonb) || jsonb_build_object('childReadAt', COALESCE(details->>'childReadAt', NOW()::text))
      WHERE id = $1 AND child_id = $2 AND user_id = $3
      AND type IN ('playrule_applied', 'repair_resolved') RETURNING id`, [req.params.id, req.childId, req.userId])
    if (!result.rowCount) return res.status(404).json({ error: 'Mitteilung nicht gefunden.' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Mitteilung konnte nicht bestätigt werden.' })
  }
})

async function logActivity(userId, childId, type, details) {
  try {
    await db.query(
      'INSERT INTO activity_log (user_id, child_id, type, details) VALUES ($1, $2, $3, $4)',
      [userId, childId, type, details]
    )
  } catch (err) {
    console.error('Log error:', err)
  }
}

// GET /api/playrules — the family's Rule Book
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, title, effect, currency, make_it_right, reason, recover_amount FROM playrules WHERE user_id = $1 ORDER BY id',
      [req.userId]
    )
    res.json({ playrules: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch PlayRules' })
  }
})

// POST /api/playrules
router.post('/', requireParent, async (req, res) => {
  const { title, effect, currency, makeItRight, reason, recoverAmount } = req.body
  const error = validateRule(req.body)
  if (error) return res.status(400).json({ error })
  const effectNum = Number.isInteger(effect) ? effect : 5
  const currencyVal = currency === 'heart' ? 'heart' : 'coin'
  try {
    const { rows } = await db.query(
      `INSERT INTO playrules (user_id, title, effect, currency, make_it_right, reason, recover_amount)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, title, effect, currency, make_it_right, reason, recover_amount`,
      [req.userId, title, effectNum, currencyVal, !!makeItRight, reason || null, makeItRight ? recoverAmount : 0]
    )
    res.status(201).json({ playrule: rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to create PlayRule' })
  }
})

// PUT /api/playrules/:id
router.put('/:id', requireParent, async (req, res) => {
  const { title, effect, currency, makeItRight, reason, recoverAmount } = req.body
  const error = validateRule(req.body)
  if (error) return res.status(400).json({ error })
  const currencyVal = currency === 'heart' ? 'heart' : 'coin'
  try {
    const { rows } = await db.query(
      `UPDATE playrules SET
        title = COALESCE($1, title),
        effect = COALESCE($2, effect),
        currency = COALESCE($3, currency),
        make_it_right = COALESCE($4, make_it_right),
        reason = COALESCE($5, reason),
        recover_amount = COALESCE($6, recover_amount)
       WHERE id = $7 AND user_id = $8
       RETURNING id, title, effect, currency, make_it_right, reason, recover_amount`,
      [title, effect, currencyVal, makeItRight, reason, recoverAmount, req.params.id, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'PlayRule not found' })
    res.json({ playrule: rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to update PlayRule' })
  }
})

// DELETE /api/playrules/:id
router.delete('/:id', requireParent, async (req, res) => {
  try {
    const { rowCount } = await db.query('DELETE FROM playrules WHERE id = $1 AND user_id = $2', [req.params.id, req.userId])
    if (!rowCount) return res.status(404).json({ error: 'PlayRule not found' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to delete PlayRule' })
  }
})

// POST /api/playrules/:id/apply — parent applies a rule to a child right now.
// Positive effect: pure recognition, awards points immediately.
// Negative effect: applies the consequence immediately, and — if the rule
// offers Make It Right — opens a repair the child can respond to (spec §17-21).
router.post('/:id/apply', requireParent, async (req, res) => {
  const { childId } = req.body
  if (!childId) return res.status(400).json({ error: 'childId required' })

  const client = await db.connect()
  try {
    await client.query('BEGIN')
    const ruleRes = await client.query(
      'SELECT id, title, effect, currency, make_it_right, reason, recover_amount FROM playrules WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    )
    const rule = ruleRes.rows[0]
    if (!rule) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'PlayRule not found' }) }
    const isHeart = rule.currency === 'heart'

    const childCheck = await client.query('SELECT id, coins, hearts FROM children WHERE id = $1 AND user_id = $2 FOR UPDATE', [childId, req.userId])
    if (!childCheck.rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Child not found' }) }

    // Hearts aren't part of the total_earned ledger (that still only tracks
    // coins, for reward-shop unlocking), and Make It Right stays a
    // coin-only concept — validateRule already refuses make_it_right on a
    // heart rule, so the repair branch below can never fire for one.
    const balance = isHeart ? childCheck.rows[0].hearts : childCheck.rows[0].coins
    const change = ruleChange(balance, rule.effect, rule.recover_amount)
    const childRes = isHeart
      ? await client.query(
          'UPDATE children SET hearts = GREATEST(0, hearts + $1) WHERE id = $2 RETURNING coins, total_earned, hearts',
          [rule.effect, childId]
        )
      : await client.query(
          'UPDATE children SET coins = GREATEST(0, coins + $1), total_earned = CASE WHEN $1 > 0 THEN total_earned + $1 ELSE total_earned END WHERE id = $2 RETURNING coins, total_earned, hearts',
          [rule.effect, childId]
        )

    let repair = null
    if (!isHeart && rule.effect < 0 && rule.make_it_right && change.recovery > 0) {
      const repairRes = await client.query(
        `INSERT INTO repairs (child_id, playrule_id, rule_title, cost, recover_amount, reason, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')
         RETURNING id, child_id, rule_title, cost, recover_amount, reason, chosen_label, status, created_at`,
        [childId, rule.id, rule.title, -change.actual, change.recovery, rule.reason]
      )
      repair = repairRes.rows[0]
    }

    await client.query(
      'INSERT INTO activity_log (user_id, child_id, type, details) VALUES ($1, $2, $3, $4)',
      [req.userId, childId, 'playrule_applied', { ruleTitle: rule.title, effect: change.actual, ruleEffect: rule.effect, currency: rule.currency, before: change.before, after: change.after, reason: rule.reason, repairId: repair?.id || null }]
    )

    await client.query('COMMIT')
    res.json({ success: true, newCoins: childRes.rows[0].coins, newHearts: childRes.rows[0].hearts, totalEarned: childRes.rows[0].total_earned, repair })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error(err)
    res.status(500).json({ error: 'Failed to apply PlayRule' })
  } finally {
    client.release()
  }
})

// GET /api/playrules/repairs/active?childId=X — the one active/waiting repair
// for a child (or null). A child token may only read its own.
router.get('/repairs/active', async (req, res) => {
  const childId = req.isChild ? req.childId : req.query.childId
  if (!childId) return res.status(400).json({ error: 'childId required' })
  if (req.isChild && String(childId) !== String(req.childId)) {
    return res.status(403).json({ error: 'Kids can only view their own repairs' })
  }
  try {
    const { rows } = await db.query(
      `SELECT r.id, r.child_id, r.rule_title, r.cost, r.recover_amount, r.reason, r.chosen_label, r.status, r.created_at
       FROM repairs r JOIN children c ON c.id = r.child_id
       WHERE r.child_id = $1 AND c.user_id = $2 AND r.status IN ('active','waiting')
       ORDER BY r.created_at DESC LIMIT 1`,
      [childId, req.userId]
    )
    res.json({ repair: rows[0] || null })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch repair' })
  }
})

// GET /api/playrules/repairs/pending — parent: all repairs awaiting review
router.get('/repairs/pending', requireParent, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT r.id, r.child_id, c.name as child_name, r.rule_title, r.cost, r.recover_amount, r.reason, r.chosen_label, r.created_at
       FROM repairs r JOIN children c ON c.id = r.child_id
       WHERE c.user_id = $1 AND r.status = 'waiting'
       ORDER BY r.created_at`,
      [req.userId]
    )
    res.json({ pending: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch pending repairs' })
  }
})

// POST /api/playrules/repairs/:id/choose — child picks how to make it right
router.post('/repairs/:id/choose', async (req, res) => {
  const { label } = req.body
  if (!label) return res.status(400).json({ error: 'label required' })
  try {
    const ownScope = req.isChild ? 'AND child_id = $3' : ''
    const params = req.isChild ? [req.params.id, label, req.childId] : [req.params.id, label]
    const { rows } = await db.query(
      `UPDATE repairs SET status = 'waiting', chosen_label = $2
       WHERE id = $1 AND child_id IN (SELECT id FROM children WHERE user_id = $${req.isChild ? 4 : 3})
       ${ownScope} AND status = 'active'
       RETURNING id, child_id, rule_title`,
      [...params, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Repair not found or not active' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to choose repair' })
  }
})

// POST /api/playrules/repairs/:id/approve — parent approves partial recovery
router.post('/repairs/:id/approve', requireParent, async (req, res) => {
  const client = await db.connect()
  try {
    await client.query('BEGIN')
    const repairRes = await client.query(
      `UPDATE repairs SET status = 'resolved', resolved_at = NOW()
       WHERE id = $1 AND child_id IN (SELECT id FROM children WHERE user_id = $2) AND status = 'waiting'
       RETURNING child_id, rule_title, recover_amount`,
      [req.params.id, req.userId]
    )
    if (!repairRes.rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Repair not found or not waiting' }) }
    const { child_id, rule_title, recover_amount } = repairRes.rows[0]

    const childRes = await client.query(
      'UPDATE children SET coins = coins + $1 WHERE id = $2 RETURNING coins',
      [recover_amount, child_id]
    )
    await client.query(
      'INSERT INTO activity_log (user_id, child_id, type, details) VALUES ($1, $2, $3, $4)',
      [req.userId, child_id, 'repair_resolved', { ruleTitle: rule_title, recovered: recover_amount }]
    )
    await client.query('COMMIT')
    res.json({ success: true, newCoins: childRes.rows[0].coins })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error(err)
    res.status(500).json({ error: 'Failed to approve repair' })
  } finally {
    client.release()
  }
})

// POST /api/playrules/repairs/:id/deny — parent sends it back for another try
router.post('/repairs/:id/deny', requireParent, async (req, res) => {
  try {
    const { rows } = await db.query(
      `UPDATE repairs SET status = 'active', chosen_label = NULL
       WHERE id = $1 AND child_id IN (SELECT id FROM children WHERE user_id = $2) AND status = 'waiting'
       RETURNING id`,
      [req.params.id, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Repair not found or not waiting' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to deny repair' })
  }
})

module.exports = router
