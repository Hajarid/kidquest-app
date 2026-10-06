const express = require('express')
const db = require('../db')
const { requireAuth, requireApproved } = require('../middleware/auth')

const router = express.Router()
router.use(requireAuth)
router.use(requireApproved)

const UNITS = new Set(['day', 'week', 'month'])
const MAX_LIMIT = 24

// A PlayRule can now target coins or hearts (see playrules.js /apply) — only
// the coin ones belong in these coin totals. Older rows predate the
// `currency` field entirely, and were always coin, so absence counts as coin.
const EARNED_CASE = `CASE type
      WHEN 'task_approved'    THEN COALESCE((details->>'coinsAwarded')::int, 0)
      WHEN 'coins_added'      THEN COALESCE((details->>'amount')::int, 0)
      WHEN 'playrule_applied' THEN CASE WHEN details->>'currency' IS DISTINCT FROM 'heart'
                                         THEN GREATEST(COALESCE((details->>'effect')::int, 0), 0) ELSE 0 END
      ELSE 0
    END`

// The negative side of a PlayRule ("coins pulled") — kept separate from
// EARNED_CASE above so the monthly chart can show +/- as two colors instead
// of a single net number. Magnitude only; sign is reapplied by the caller.
const DEDUCTED_CASE = `CASE
      WHEN type = 'playrule_applied' AND details->>'currency' IS DISTINCT FROM 'heart'
        THEN -LEAST(COALESCE((details->>'effect')::int, 0), 0)
      ELSE 0
    END`

// GET /api/stats/earned?childId=X&unit=month|week|day&limit=N
// Coins EARNED (not the spendable balance, not lifetime total_earned) bucketed
// by week or month, derived entirely from activity_log — no schema change, no
// reset job. "This month" is just the last bucket; older buckets are the
// child's own history to compare against. Deliberately not requireParent: the
// child's own Karte calls this for itself, same as GET /tasks/:childId/today.
router.get('/earned', async (req, res) => {
  const { childId } = req.query
  const unit = UNITS.has(req.query.unit) ? req.query.unit : 'month'
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(req.query.limit, 10) || 6))
  if (!childId) return res.status(400).json({ error: 'childId required' })

  // A child token may only read its own stats.
  if (req.isChild && String(childId) !== String(req.childId)) {
    return res.status(403).json({ error: 'Kids can only view their own progress' })
  }

  try {
    // Verify child belongs to this family
    const childCheck = await db.query(
      'SELECT id FROM children WHERE id = $1 AND user_id = $2',
      [childId, req.userId]
    )
    if (!childCheck.rows[0]) return res.status(404).json({ error: 'Child not found' })

    // Only the activity types that actually raise total_earned count as
    // "earned" — coins_added is already sign-specific (coins.js only inserts
    // it for positive adjustments), but playrule_applied covers both
    // recognition and consequences under the same type name, so its effect
    // must be clamped to 0 rather than allowed to subtract.
    let rows
    if (unit === 'day') {
      // A daily chart needs a fixed run of calendar days — including the
      // ones with zero activity — or the kid can't tell which day is which.
      ;({ rows } = await db.query(
        `SELECT gs.day AS period, COALESCE(SUM(${EARNED_CASE}), 0) AS earned, COALESCE(SUM(${DEDUCTED_CASE}), 0) AS deducted
         FROM generate_series(
           date_trunc('day', now()) - ($2::int - 1) * interval '1 day',
           date_trunc('day', now()),
           interval '1 day'
         ) AS gs(day)
         LEFT JOIN activity_log a
           ON date_trunc('day', a.created_at) = gs.day
           AND a.child_id = $1
           AND a.type IN ('task_approved', 'coins_added', 'playrule_applied')
         GROUP BY gs.day
         ORDER BY gs.day ASC`,
        [childId, limit]
      ))
    } else {
      // Zero-fill week/month buckets too (same reasoning as the day branch
      // above) — otherwise a family that only started this month, or skipped
      // one, gets a chart with fewer bars than `limit` instead of a flat one.
      // `unit` is whitelisted to 'week'/'month' by UNITS above, so it's safe
      // to splice into the interval literal here.
      const step = `interval '1 ${unit}'`
      ;({ rows } = await db.query(
        `SELECT gs.period AS period, COALESCE(SUM(${EARNED_CASE}), 0) AS earned, COALESCE(SUM(${DEDUCTED_CASE}), 0) AS deducted
         FROM generate_series(
           date_trunc($2, now()) - ($3::int - 1) * ${step},
           date_trunc($2, now()),
           ${step}
         ) AS gs(period)
         LEFT JOIN activity_log a
           ON date_trunc($2, a.created_at) = gs.period
           AND a.child_id = $1
           AND a.type IN ('task_approved', 'coins_added', 'playrule_applied')
         GROUP BY gs.period
         ORDER BY gs.period ASC`,
        [childId, unit, limit]
      ))
    }

    res.json({ periods: rows.map(r => ({ start: r.period, earned: Number(r.earned) || 0, deducted: Number(r.deducted) || 0 })) })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch earned stats' })
  }
})

module.exports = router
