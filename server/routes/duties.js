const express = require('express')
const db = require('../db')
const { requireAuth, requireParent, requireApproved } = require('../middleware/auth')
const { safeDate, CHILDREN_FOR_DUTY_SQL } = require('../util')

const router = express.Router()
router.use(requireAuth)
router.use(requireApproved)

const QUEST_CATEGORIES = new Set(['essential', 'powerup', 'kindness'])

// undefined/null = not provided (keep as is). An empty list = every child.
// Anything else must be ids of this parent's own children.
async function validChildIds(userId, childIds) {
  if (childIds === undefined || childIds === null) return { ok: true, ids: null }
  if (!Array.isArray(childIds) || !childIds.every(id => Number.isInteger(id) && id > 0)) return { ok: false }
  const ids = [...new Set(childIds)]
  if (ids.length === 0) return { ok: true, ids }
  const { rows } = await db.query(
    'SELECT id FROM children WHERE user_id = $1 AND id = ANY($2::int[])',
    [userId, ids]
  )
  return { ok: rows.length === ids.length, ids }
}

async function writeDutyChildren(dutyId, ids) {
  await db.query('DELETE FROM duty_children WHERE duty_id = $1', [dutyId])
  for (const childId of ids) {
    await db.query('INSERT INTO duty_children (duty_id, child_id) VALUES ($1, $2)', [dutyId, childId])
  }
}

async function loadChildIds(dutyId) {
  const { rows } = await db.query(
    'SELECT child_id FROM duty_children WHERE duty_id = $1 ORDER BY child_id',
    [dutyId]
  )
  return rows.map(r => r.child_id)
}

// GET /api/duties
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT d.id, d.name, d.icon, d.coins, d.recurring, d.category, d.quest_category, d.approval_required, d.hearts,
              COALESCE((SELECT array_agg(dc.child_id ORDER BY dc.child_id) FROM duty_children dc WHERE dc.duty_id = d.id), '{}') AS child_ids
       FROM duties d WHERE d.user_id = $1 ORDER BY d.id`,
      [req.userId]
    )
    res.json({ duties: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch duties' })
  }
})

// POST /api/duties
router.post('/', requireParent, async (req, res) => {
  const { name, icon, coins, recurring, category, questCategory, approvalRequired, hearts, childIds } = req.body
  if (!name) return res.status(400).json({ error: 'Name required' })
  if (coins !== undefined && (!Number.isInteger(coins) || coins < 0 || coins > 100000)) {
    return res.status(400).json({ error: 'coins must be a non-negative whole number' })
  }
  if (questCategory !== undefined && !QUEST_CATEGORIES.has(questCategory)) {
    return res.status(400).json({ error: 'questCategory must be essential, powerup, or kindness' })
  }
  if (hearts !== undefined && (!Number.isInteger(hearts) || hearts < 0 || hearts > 1000)) {
    return res.status(400).json({ error: 'hearts must be a non-negative whole number' })
  }
  const chosen = await validChildIds(req.userId, childIds)
  if (!chosen.ok) return res.status(400).json({ error: 'childIds must be your own children' })
  try {
    const { rows } = await db.query(
      `INSERT INTO duties (user_id, name, icon, coins, recurring, category, quest_category, approval_required, hearts)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, name, icon, coins, recurring, category, quest_category, approval_required, hearts`,
      [req.userId, name, icon || '⭐', coins ?? 1, recurring ?? true, category || 'morning',
        questCategory || 'essential', approvalRequired ?? true, hearts ?? 0]
    )
    const newDuty = rows[0]
    const ids = chosen.ids || []
    if (ids.length) await writeDutyChildren(newDuty.id, ids)
    if (newDuty.recurring) {
      const today = safeDate(req.query.date)
      const kids = await db.query(CHILDREN_FOR_DUTY_SQL, [req.userId, ids])
      for (const kid of kids.rows) {
        await db.query(
          'INSERT INTO daily_assignments (child_id, duty_id, date) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [kid.id, newDuty.id, today]
        )
      }
    }
    await logActivity(req.userId, null, 'duty_created', { dutyName: name })
    res.status(201).json({ duty: { ...newDuty, child_ids: ids } })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to create duty' })
  }
})

// PUT /api/duties/:id
router.put('/:id', requireParent, async (req, res) => {
  const { name, icon, coins, recurring, category, questCategory, approvalRequired, hearts, childIds } = req.body
  if (coins !== undefined && coins !== null && (!Number.isInteger(coins) || coins < 0 || coins > 100000)) {
    return res.status(400).json({ error: 'coins must be a non-negative whole number' })
  }
  if (questCategory !== undefined && questCategory !== null && !QUEST_CATEGORIES.has(questCategory)) {
    return res.status(400).json({ error: 'questCategory must be essential, powerup, or kindness' })
  }
  if (hearts !== undefined && hearts !== null && (!Number.isInteger(hearts) || hearts < 0 || hearts > 1000)) {
    return res.status(400).json({ error: 'hearts must be a non-negative whole number' })
  }
  const chosen = await validChildIds(req.userId, childIds)
  if (!chosen.ok) return res.status(400).json({ error: 'childIds must be your own children' })
  try {
    const { rows } = await db.query(
      `UPDATE duties SET
        name = COALESCE($1, name),
        icon = COALESCE($2, icon),
        coins = COALESCE($3, coins),
        recurring = COALESCE($4, recurring),
        category = COALESCE($5, category),
        quest_category = COALESCE($6, quest_category),
        approval_required = COALESCE($7, approval_required),
        hearts = COALESCE($8, hearts)
       WHERE id = $9 AND user_id = $10
       RETURNING id, name, icon, coins, recurring, category, quest_category, approval_required, hearts`,
      [name, icon, coins, recurring, category, questCategory, approvalRequired, hearts, req.params.id, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Duty not found' })
    const duty = rows[0]
    if (chosen.ids !== null) {
      await writeDutyChildren(duty.id, chosen.ids)
      if (duty.recurring) {
        // Today's still-pending assignments follow the new list; done or approved ones are kept.
        const today = safeDate(req.query.date)
        await db.query(
          `DELETE FROM daily_assignments da
           WHERE da.duty_id = $1 AND da.date = $2 AND da.status = 'pending'
             AND da.child_id NOT IN (SELECT c.id FROM children c
               WHERE c.user_id = $3 AND (cardinality($4::int[]) = 0 OR c.id = ANY($4::int[])))`,
          [duty.id, today, req.userId, chosen.ids]
        )
        await db.query(
          `INSERT INTO daily_assignments (child_id, duty_id, date)
           SELECT c.id, $1, $2 FROM children c
           WHERE c.user_id = $3 AND (cardinality($4::int[]) = 0 OR c.id = ANY($4::int[]))
           ON CONFLICT DO NOTHING`,
          [duty.id, today, req.userId, chosen.ids]
        )
      }
    }
    const ids = chosen.ids ?? await loadChildIds(duty.id)
    res.json({ duty: { ...duty, child_ids: ids } })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to update duty' })
  }
})

// DELETE /api/duties/:id
router.delete('/:id', requireParent, async (req, res) => {
  try {
    // Remove today's pending assignments for this duty before deleting.
    // Scoped by ownership — without the subquery this deleted OTHER families'
    // assignment rows before the ownership check ever ran.
    const today = safeDate(req.query.date)
    await db.query(
      `DELETE FROM daily_assignments
       WHERE duty_id = $1 AND date = $2 AND status = 'pending'
       AND duty_id IN (SELECT id FROM duties WHERE user_id = $3)`,
      [req.params.id, today, req.userId]
    )
    const { rowCount } = await db.query(
      'DELETE FROM duties WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    )
    if (!rowCount) return res.status(404).json({ error: 'Duty not found' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to delete duty' })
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
