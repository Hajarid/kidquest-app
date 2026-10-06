// Web Push (VAPID) — parent-side notifications when a kid submits a quest.
// Subscriptions persist in users.web_push_subscriptions JSONB (column added by
// migrate-v3.sql, which deploy.sh now applies automatically; the graceful
// degradation below covers databases that predate it).

const express = require('express')
const webpush = require('web-push')
const db = require('../db')
const { requireAuth, requireParent, requireApproved } = require('../middleware/auth')

const router = express.Router()

// VAPID — pass-through; if not set, push is effectively disabled.
const VAPID_PUB = process.env.VAPID_PUBLIC_KEY
const VAPID_PRIV = process.env.VAPID_PRIVATE_KEY
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:noreply@example.com'
const VAPID_READY = !!(VAPID_PUB && VAPID_PRIV)
if (VAPID_READY) webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUB, VAPID_PRIV)

// GET /api/push/key — public VAPID key for client subscribe()
router.get('/key', (req, res) => {
  res.json({ publicKey: VAPID_PUB || null, enabled: VAPID_READY })
})

// Read existing subscriptions for a user (graceful: returns [] when column missing).
async function readSubs(userId) {
  try {
    const { rows } = await db.query('SELECT web_push_subscriptions FROM users WHERE id = $1', [userId])
    return rows[0]?.web_push_subscriptions || []
  } catch (e) {
    if (e.code === '42703') return null // column missing — caller treats as "feature off"
    throw e
  }
}
async function writeSubs(userId, subs) {
  try {
    await db.query('UPDATE users SET web_push_subscriptions = $1 WHERE id = $2', [JSON.stringify(subs), userId])
    return true
  } catch (e) {
    if (e.code === '42703') return false
    throw e
  }
}

// POST /api/push/subscribe — store a PushSubscription for the parent.
router.post('/subscribe', requireAuth, requireParent, requireApproved, async (req, res) => {
  if (!VAPID_READY) return res.status(503).json({ error: 'Push not configured on the server' })
  const sub = req.body?.subscription
  if (!sub?.endpoint) return res.status(400).json({ error: 'Subscription required' })
  try {
    const existing = await readSubs(req.userId)
    if (existing == null) return res.status(503).json({ error: 'Push storage not migrated yet' })
    const next = existing.filter(s => s.endpoint !== sub.endpoint).concat([sub])
    const ok = await writeSubs(req.userId, next)
    if (!ok) return res.status(503).json({ error: 'Push storage not migrated yet' })
    res.json({ success: true, count: next.length })
  } catch (err) {
    console.error('push subscribe', err)
    res.status(500).json({ error: 'Failed to save subscription' })
  }
})

// POST /api/push/unsubscribe — remove a subscription by endpoint.
router.post('/unsubscribe', requireAuth, requireParent, async (req, res) => {
  const endpoint = req.body?.endpoint
  if (!endpoint) return res.status(400).json({ error: 'endpoint required' })
  try {
    const existing = await readSubs(req.userId)
    if (existing == null) return res.json({ success: true })
    const next = existing.filter(s => s.endpoint !== endpoint)
    await writeSubs(req.userId, next)
    res.json({ success: true, count: next.length })
  } catch (err) {
    console.error('push unsubscribe', err)
    res.status(500).json({ error: 'Failed to remove subscription' })
  }
})

// Helper used by other routes (e.g. tasks.js when a kid submits) to fire a push.
async function sendToUser(userId, payload) {
  if (!VAPID_READY) return
  let subs
  try { subs = await readSubs(userId) } catch { return }
  if (!subs || subs.length === 0) return
  const body = JSON.stringify(payload)
  const survivors = []
  for (const sub of subs) {
    try { await webpush.sendNotification(sub, body); survivors.push(sub) }
    catch (err) {
      // 404/410 = endpoint dead; drop it silently. Other errors: keep, log.
      if (err.statusCode === 404 || err.statusCode === 410) continue
      console.error('push send', err.statusCode, err.body || err.message)
      survivors.push(sub)
    }
  }
  if (survivors.length !== subs.length) {
    try { await writeSubs(userId, survivors) } catch { /* graceful */ }
  }
}

module.exports = router
module.exports.sendToUser = sendToUser
