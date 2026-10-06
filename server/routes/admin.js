const express = require('express')
const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const db = require('../db')
const rateLimit = require('../middleware/rateLimit')

const router = express.Router()
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 })

// The admin area has its own login (ADMIN_USERNAME and ADMIN_PASSWORD in
// server/.env), separate from any parent account. A successful login returns
// a token that expires after 8 hours, and only these routes accept it.
function sameSecret(given, expected) {
  const a = crypto.createHash('sha256').update(String(given ?? '')).digest()
  const b = crypto.createHash('sha256').update(String(expected)).digest()
  return crypto.timingSafeEqual(a, b)
}

// POST /api/admin/session
router.post('/session', loginLimiter, (req, res) => {
  const { ADMIN_USERNAME, ADMIN_PASSWORD, JWT_SECRET } = process.env
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD) return res.status(503).json({ error: 'Admin login is not configured' })
  const { username, password } = req.body || {}
  if (!sameSecret(username, ADMIN_USERNAME) || !sameSecret(password, ADMIN_PASSWORD)) {
    return res.status(401).json({ error: 'Wrong username or password' })
  }
  res.json({ token: jwt.sign({ admin: true }, JWT_SECRET, { expiresIn: '8h' }) })
})

function requireAdminSession(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '')
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    if (payload.admin !== true) throw new Error('not an admin token')
    next()
  } catch {
    res.status(401).json({ error: 'Admin login required' })
  }
}

router.use(requireAdminSession)

// GET /api/admin/users — every family account, newest first
router.get('/users', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.email, u.family_name, u.approved, u.created_at,
              COUNT(c.id) as child_count
       FROM users u
       LEFT JOIN children c ON c.user_id = u.id
       WHERE u.is_admin = false
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    )
    res.json({ users: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch users' })
  }
})

// POST /api/admin/users/:id/approve
router.post('/users/:id/approve', async (req, res) => {
  try {
    const { rows } = await db.query(
      'UPDATE users SET approved = true WHERE id = $1 AND is_admin = false RETURNING id, email, family_name, approved',
      [req.params.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'User not found' })
    res.json({ user: rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to approve user' })
  }
})

module.exports = router
