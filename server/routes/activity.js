const express = require('express')
const db = require('../db')
const { requireAuth, requireParent, requireApproved } = require('../middleware/auth')

const router = express.Router()
router.use(requireAuth)
router.use(requireParent) // the family activity log is a parent-dashboard surface
router.use(requireApproved)

// GET /api/activity-log
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT al.id, al.type, al.details, al.created_at, c.name as child_name
       FROM activity_log al
       LEFT JOIN children c ON c.id = al.child_id
       WHERE al.user_id = $1
         AND al.created_at >= now() - interval '7 days'
       ORDER BY al.created_at DESC
       LIMIT 200`,
      [req.userId]
    )
    res.json({ log: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch activity log' })
  }
})

// DELETE /api/activity-log/:id — a parent removing a mistaken/duplicate log
// line. This only trims the audit trail itself: it does not touch coins,
// hearts, or total_earned on the children row (those were already applied
// when the original action happened), so it's safe/non-destructive to the
// family's balances. It DOES feed back into stats.js's monthly/weekly
// aggregation (computed live from this table), so deleting an earning entry
// will correspondingly reduce the Karte/parent-dashboard totals for that
// period — expected, since that's the same source of truth.
router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM activity_log WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    )
    if (!rowCount) return res.status(404).json({ error: 'Entry not found' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to delete activity entry' })
  }
})

module.exports = router
