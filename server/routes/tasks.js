const express = require('express')
const db = require('../db')
const { requireAuth, requireParent, requireApproved } = require('../middleware/auth')
const { safeDate, DUTIES_FOR_CHILD_SQL } = require('../util')
const { sendToUser: sendPushToUser } = require('./push')

const router = express.Router()
router.use(requireAuth)
router.use(requireApproved)

// GET /api/tasks/:childId/today
router.get('/:childId/today', async (req, res) => {
  const { childId } = req.params
  // A child token may only read its own task list.
  if (req.isChild && String(childId) !== String(req.childId)) {
    return res.status(403).json({ error: 'Kids can only view their own quests' })
  }
  // Use client's local date if valid and near server time, else server UTC
  const today = safeDate(req.query.date)

  try {
    // Verify child belongs to this family
    const childCheck = await db.query(
      'SELECT id FROM children WHERE id = $1 AND user_id = $2',
      [childId, req.userId]
    )
    if (!childCheck.rows[0]) return res.status(404).json({ error: 'Child not found' })

    // Auto-assign recurring duties if not done yet today
    const existing = await db.query(
      'SELECT COUNT(*) FROM daily_assignments WHERE child_id = $1 AND date = $2',
      [childId, today]
    )
    if (parseInt(existing.rows[0].count) === 0) {
      const duties = await db.query(DUTIES_FOR_CHILD_SQL, [req.userId, childId])
      for (const duty of duties.rows) {
        await db.query(
          'INSERT INTO daily_assignments (child_id, duty_id, date) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [childId, duty.id, today]
        )
      }
    }

    const { rows } = await db.query(
      `SELECT da.id, da.duty_id, da.status, da.assigned_at, da.completed_at, da.approved_at,
              d.name, d.icon, d.coins, d.category, d.quest_category, d.approval_required, d.hearts
       FROM daily_assignments da
       JOIN duties d ON d.id = da.duty_id
       WHERE da.child_id = $1 AND da.date = $2
       ORDER BY
         CASE d.quest_category WHEN 'essential' THEN 0 WHEN 'powerup' THEN 1 ELSE 2 END,
         d.name`,
      [childId, today]
    )
    res.json({ tasks: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch tasks' })
  }
})

// POST /api/tasks/:taskId/done  — kid marks task done.
// A Quest Card with approval_required = false auto-approves immediately
// (spec §11.7 — "Start Quest -> I'm Done" needs no waiting screen); otherwise
// it moves to 'done' and waits in the parent's Approvals queue.
router.post('/:taskId/done', async (req, res) => {
  const { taskId } = req.params

  try {
    // Verify the task belongs to a child in this family; a child token is
    // further restricted to its own tasks (never a sibling's).
    const ownScope = req.isChild ? 'AND da.child_id = $3' : ''
    const params = req.isChild ? [taskId, req.userId, req.childId] : [taskId, req.userId]
    const { rows } = await db.query(
      `UPDATE daily_assignments da SET status = 'done', completed_at = NOW()
       FROM duties d
       WHERE da.id = $1 AND d.id = da.duty_id
       AND da.child_id IN (SELECT id FROM children WHERE user_id = $2)
       ${ownScope}
       AND da.status = 'pending'
       RETURNING da.id, da.child_id, da.duty_id, d.approval_required`,
      params
    )
    if (!rows[0]) return res.status(404).json({ error: 'Task not found or already submitted' })

    const task = rows[0]
    const dutyRes = await db.query('SELECT name, coins, hearts FROM duties WHERE id = $1', [task.duty_id])
    const duty = dutyRes.rows[0]

    if (!task.approval_required) {
      // No approval needed: award immediately, same as the approve endpoint.
      const client = await db.connect()
      try {
        await client.query('BEGIN')
        await client.query(
          `UPDATE daily_assignments SET status = 'approved', approved_at = NOW() WHERE id = $1`,
          [taskId]
        )
        const childRes = await client.query(
          `UPDATE children SET coins = coins + $1, total_earned = total_earned + $1, hearts = hearts + $2
           WHERE id = $3 RETURNING coins, total_earned, hearts`,
          [duty.coins, duty.hearts || 0, task.child_id]
        )
        await client.query(
          'INSERT INTO activity_log (user_id, child_id, type, details) VALUES ($1, $2, $3, $4)',
          [req.userId, task.child_id, 'task_approved', { dutyName: duty.name, coinsAwarded: duty.coins, heartsAwarded: duty.hearts || 0 }]
        )
        await client.query('COMMIT')
        return res.json({
          success: true,
          autoApproved: true,
          coinsAwarded: duty.coins,
          heartsAwarded: duty.hearts || 0,
          newCoins: childRes.rows[0].coins,
          totalEarned: childRes.rows[0].total_earned,
          newHearts: childRes.rows[0].hearts,
        })
      } catch (err) {
        await client.query('ROLLBACK')
        throw err
      } finally {
        client.release()
      }
    }

    await logActivity(req.userId, task.child_id, 'task_submitted', {
      dutyName: duty.name,
      taskId,
    })

    // Fire-and-forget push to the parent. Never blocks the response.
    const childRes = await db.query('SELECT name FROM children WHERE id = $1', [task.child_id])
    const childName = childRes.rows[0]?.name || 'A kid'
    sendPushToUser(req.userId, {
      title: `${childName} submitted a quest`,
      body: duty.name ? `“${duty.name}” is waiting for your approval.` : 'Tap to review.',
      url: '/parent',
      tag: `task-${taskId}`,
    }).catch(err => console.error('push send (task_submitted)', err))

    res.json({ success: true, autoApproved: false })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to mark task done' })
  }
})

// GET /api/tasks/pending  — parent gets all pending approvals
router.get('/pending', requireParent, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT da.id, da.child_id, da.duty_id, da.completed_at,
              c.name as child_name, c.theme,
              d.name as duty_name, d.icon, d.coins, d.quest_category, d.hearts
       FROM daily_assignments da
       JOIN children c ON c.id = da.child_id
       JOIN duties d ON d.id = da.duty_id
       WHERE c.user_id = $1 AND da.status = 'done'
       ORDER BY da.completed_at`,
      [req.userId]
    )
    res.json({ pending: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch pending approvals' })
  }
})

// POST /api/tasks/:taskId/approve  — parent approves
router.post('/:taskId/approve', requireParent, async (req, res) => {
  const client = await db.connect()
  try {
    await client.query('BEGIN')

    const taskRes = await client.query(
      `UPDATE daily_assignments SET status = 'approved', approved_at = NOW()
       WHERE id = $1
       AND child_id IN (SELECT id FROM children WHERE user_id = $2)
       AND status = 'done'
       RETURNING child_id, duty_id`,
      [req.params.taskId, req.userId]
    )
    if (!taskRes.rows[0]) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Task not found or not in done state' })
    }

    const { child_id, duty_id } = taskRes.rows[0]
    const dutyRes = await client.query('SELECT name, coins, hearts FROM duties WHERE id = $1', [duty_id])
    const duty = dutyRes.rows[0]

    // Award coins (+ kindness hearts, if any)
    const childRes = await client.query(
      `UPDATE children SET coins = coins + $1, total_earned = total_earned + $1, hearts = hearts + $2
       WHERE id = $3 RETURNING coins, total_earned, hearts`,
      [duty.coins, duty.hearts || 0, child_id]
    )

    await client.query(
      'INSERT INTO activity_log (user_id, child_id, type, details) VALUES ($1, $2, $3, $4)',
      [req.userId, child_id, 'task_approved', { dutyName: duty.name, coinsAwarded: duty.coins, heartsAwarded: duty.hearts || 0 }]
    )

    await client.query('COMMIT')
    res.json({
      success: true,
      coinsAwarded: duty.coins,
      heartsAwarded: duty.hearts || 0,
      newCoins: childRes.rows[0].coins,
      totalEarned: childRes.rows[0].total_earned,
      newHearts: childRes.rows[0].hearts,
    })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error(err)
    res.status(500).json({ error: 'Failed to approve task' })
  } finally {
    client.release()
  }
})

// POST /api/tasks/:taskId/reject  — parent rejects (optional { reason })
router.post('/:taskId/reject', requireParent, async (req, res) => {
  const reason = (req.body?.reason || '').toString().slice(0, 200) || null
  try {
    const { rows } = await db.query(
      `UPDATE daily_assignments SET status = 'pending', completed_at = NULL
       WHERE id = $1
       AND child_id IN (SELECT id FROM children WHERE user_id = $2)
       AND status = 'done'
       RETURNING child_id, duty_id`,
      [req.params.taskId, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Task not found or not in done state' })

    const dutyRes = await db.query('SELECT name FROM duties WHERE id = $1', [rows[0].duty_id])
    await logActivity(req.userId, rows[0].child_id, 'task_rejected', {
      dutyName: dutyRes.rows[0]?.name,
      reason,
    })

    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to reject task' })
  }
})

// POST /api/tasks/:childId/reset  — parent resets today's tasks for a child
router.post('/:childId/reset', requireParent, async (req, res) => {
  const { childId } = req.params
  const today = safeDate(req.query.date)

  try {
    // Verify child belongs to this family
    const childCheck = await db.query(
      'SELECT id FROM children WHERE id = $1 AND user_id = $2',
      [childId, req.userId]
    )
    if (!childCheck.rows[0]) return res.status(404).json({ error: 'Child not found' })

    // Delete all today's assignments (including approved)
    await db.query(
      'DELETE FROM daily_assignments WHERE child_id = $1 AND date = $2',
      [childId, today]
    )

    // Re-assign recurring duties
    const duties = await db.query(DUTIES_FOR_CHILD_SQL, [req.userId, childId])
    for (const duty of duties.rows) {
      await db.query(
        'INSERT INTO daily_assignments (child_id, duty_id, date) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [childId, duty.id, today]
      )
    }

    // Return fresh task list
    const { rows } = await db.query(
      `SELECT da.id, da.duty_id, da.status, da.assigned_at, da.completed_at, da.approved_at,
              d.name, d.icon, d.coins, d.category, d.quest_category, d.approval_required, d.hearts
       FROM daily_assignments da
       JOIN duties d ON d.id = da.duty_id
       WHERE da.child_id = $1 AND da.date = $2
       ORDER BY
         CASE d.quest_category WHEN 'essential' THEN 0 WHEN 'powerup' THEN 1 ELSE 2 END,
         d.name`,
      [childId, today]
    )
    res.json({ tasks: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to reset tasks' })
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
