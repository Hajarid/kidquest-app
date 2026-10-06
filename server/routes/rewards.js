const express = require('express')
const db = require('../db')
const { requireAuth, requireParent, requireApproved } = require('../middleware/auth')

const router = express.Router()
router.use(requireAuth)
router.use(requireApproved)

// GET /api/rewards
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, name, icon, cost, category, approval_required FROM rewards WHERE user_id = $1 ORDER BY cost',
      [req.userId]
    )
    res.json({ rewards: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch rewards' })
  }
})

// POST /api/rewards
router.post('/', requireParent, async (req, res) => {
  const { name, icon, cost, category, approvalRequired } = req.body
  if (!name) return res.status(400).json({ error: 'Name required' })
  if (cost !== undefined && (!Number.isInteger(cost) || cost < 0 || cost > 100000)) {
    return res.status(400).json({ error: 'cost must be a non-negative whole number' })
  }
  try {
    const { rows } = await db.query(
      `INSERT INTO rewards (user_id, name, icon, cost, category, approval_required)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, icon, cost, category, approval_required`,
      [req.userId, name, icon || '🎁', cost ?? 10, category || 'treat', approvalRequired ?? true]
    )
    await logActivity(req.userId, null, 'reward_created', { rewardName: name })
    res.status(201).json({ reward: rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to create reward' })
  }
})

// PUT /api/rewards/:id
router.put('/:id', requireParent, async (req, res) => {
  const { name, icon, cost, category, approvalRequired } = req.body
  if (cost !== undefined && cost !== null && (!Number.isInteger(cost) || cost < 0 || cost > 100000)) {
    return res.status(400).json({ error: 'cost must be a non-negative whole number' })
  }
  try {
    const { rows } = await db.query(
      `UPDATE rewards SET
        name = COALESCE($1, name),
        icon = COALESCE($2, icon),
        cost = COALESCE($3, cost),
        category = COALESCE($4, category),
        approval_required = COALESCE($5, approval_required)
       WHERE id = $6 AND user_id = $7
       RETURNING id, name, icon, cost, category, approval_required`,
      [name, icon, cost, category, approvalRequired, req.params.id, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Reward not found' })
    res.json({ reward: rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to update reward' })
  }
})

// DELETE /api/rewards/:id
router.delete('/:id', requireParent, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM rewards WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    )
    if (!rowCount) return res.status(404).json({ error: 'Reward not found' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to delete reward' })
  }
})

// POST /api/rewards/:id/redeem — a child asks for a reward ("Nutzen"). It stays
// 'waiting' until a parent confirms it, then 'approved' until the child confirms
// receipt, which is when the coins are spent.
router.post('/:id/redeem', async (req, res) => {
  const { childId } = req.body
  if (!childId) return res.status(400).json({ error: 'childId required' })

  // A child token may only use a PlayCard for itself — never for a sibling.
  if (req.isChild && String(childId) !== String(req.childId)) {
    return res.status(403).json({ error: 'Kids can only use PlayCards for themselves' })
  }

  const client = await db.connect()
  try {
    await client.query('BEGIN')

    // Verify child belongs to this family
    const childRes = await client.query(
      'SELECT id, name, coins FROM children WHERE id = $1 AND user_id = $2',
      [childId, req.userId]
    )
    const child = childRes.rows[0]
    if (!child) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Child not found' })
    }

    // Get reward (PlayCard)
    const rewardRes = await client.query(
      'SELECT id, name, cost, approval_required FROM rewards WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    )
    const reward = rewardRes.rows[0]
    if (!reward) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'PlayCard not found' })
    }

    if (child.coins < reward.cost) {
      await client.query('ROLLBACK')
      return res.status(400).json({ error: 'Not enough coins yet' })
    }

    const open = await client.query(
      `SELECT id FROM redemptions WHERE child_id = $1 AND reward_id = $2 AND status IN ('waiting', 'approved')`,
      [childId, reward.id]
    )
    if (open.rows[0]) {
      await client.query('ROLLBACK')
      return res.status(409).json({ error: 'Already requested' })
    }

    // Every use waits for a parent; the coins are only spent when the child
    // confirms receipt (see /redeemed/:id/receive).
    const redemption = await client.query(
      `INSERT INTO redemptions (child_id, reward_id, reward_name, cost, status, given)
       VALUES ($1, $2, $3, $4, 'waiting', false) RETURNING id, status`,
      [childId, reward.id, reward.name, reward.cost]
    )

    await client.query(
      'INSERT INTO activity_log (user_id, child_id, type, details) VALUES ($1, $2, $3, $4)',
      [req.userId, childId, 'reward_use_requested', { rewardName: reward.name, cost: reward.cost }]
    )

    await client.query('COMMIT')
    res.json({ success: true, status: redemption.rows[0].status, redemptionId: redemption.rows[0].id })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error(err)
    res.status(500).json({ error: 'PlayCard use failed' })
  } finally {
    client.release()
  }
})

// POST /api/rewards/redeemed/:id/approve — parent confirms a requested reward.
// The child then sees "Erhalten?" and confirms receipt, which spends the coins.
router.post('/redeemed/:id/approve', requireParent, async (req, res) => {
  try {
    const { rows } = await db.query(
      `UPDATE redemptions SET status = 'approved'
       WHERE id = $1
       AND child_id IN (SELECT id FROM children WHERE user_id = $2)
       AND status = 'waiting'
       RETURNING id, child_id, reward_name, cost`,
      [req.params.id, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Redemption not found or not waiting' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to approve PlayCard use' })
  }
})

// POST /api/rewards/redeemed/:id/receive — the child confirms they got the
// reward. This is the moment the coins are actually spent.
router.post('/redeemed/:id/receive', async (req, res) => {
  if (!req.isChild) return res.status(403).json({ error: 'Only the child can confirm receipt' })
  const client = await db.connect()
  try {
    await client.query('BEGIN')
    const { rows } = await client.query(
      `SELECT id, child_id, reward_name, cost FROM redemptions
       WHERE id = $1 AND child_id = $2 AND status = 'approved' FOR UPDATE`,
      [req.params.id, req.childId]
    )
    const redemption = rows[0]
    if (!redemption) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Nothing to confirm' })
    }
    const child = await client.query(
      'UPDATE children SET coins = coins - $1 WHERE id = $2 AND coins >= $1 RETURNING coins',
      [redemption.cost, redemption.child_id]
    )
    if (!child.rows[0]) {
      await client.query('ROLLBACK')
      return res.status(400).json({ error: 'Not enough coins yet' })
    }
    await client.query(`UPDATE redemptions SET status = 'used', given = true WHERE id = $1`, [redemption.id])
    await client.query(
      'INSERT INTO activity_log (user_id, child_id, type, details) VALUES ($1, $2, $3, $4)',
      [req.userId, redemption.child_id, 'reward_redeemed', { rewardName: redemption.reward_name, cost: redemption.cost }]
    )
    await client.query('COMMIT')
    res.json({ success: true, newCoins: child.rows[0].coins })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    console.error(err)
    res.status(500).json({ error: 'Failed to confirm reward' })
  } finally {
    client.release()
  }
})

// POST /api/rewards/redeemed/:id/deny — parent sends a waiting PlayCard use back.
router.post('/redeemed/:id/deny', requireParent, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      `DELETE FROM redemptions WHERE id = $1
       AND child_id IN (SELECT id FROM children WHERE user_id = $2) AND status = 'waiting'`,
      [req.params.id, req.userId]
    )
    if (!rowCount) return res.status(404).json({ error: 'Redemption not found or not waiting' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to deny PlayCard use' })
  }
})

// GET /api/rewards/redeemed — a child token sees only its own history
router.get('/redeemed', async (req, res) => {
  try {
    const params = [req.userId]
    let childFilter = ''
    if (req.isChild) {
      params.push(req.childId)
      childFilter = 'AND r.child_id = $2'
    }
    const { rows } = await db.query(
      `SELECT r.id, r.child_id, r.reward_id, c.name as child_name, r.reward_name, r.cost, r.redeemed_at, r.given, r.status
       FROM redemptions r
       JOIN children c ON c.id = r.child_id
       WHERE c.user_id = $1 ${childFilter}
       ORDER BY r.redeemed_at DESC
       LIMIT 100`,
      params
    )
    res.json({ redemptions: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch redemptions' })
  }
})

// PUT /api/rewards/redeemed/:id/given
router.put('/redeemed/:id/given', requireParent, async (req, res) => {
  try {
    const { rows } = await db.query(
      `UPDATE redemptions SET given = true
       WHERE id = $1
       AND child_id IN (SELECT id FROM children WHERE user_id = $2)
       RETURNING id`,
      [req.params.id, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Redemption not found' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to update redemption' })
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

module.exports = router
