const express = require('express')
const bcrypt = require('bcryptjs')
const db = require('../db')
const { requireAuth, requireParent, requireApproved } = require('../middleware/auth')

const router = express.Router()
router.use(requireAuth)

// The avatar picker is an identity choice, not family administration — a
// kid may change their OWN avatar. Every other route on this router is
// parent-only, so this one alone has to sit before the router-wide
// requireParent below, with its own ownership check (mirrors the pattern in
// stats.js's /earned route).
const AVATAR_SLUGS = new Set(['amongus', 'gamer', 'catpurple', 'fairy', 'catpink', 'minecraft', 'explorer', 'cinderella', 'fighter', 'trainer'])

// PUT /api/children/:id/avatar
router.put('/:id/avatar', requireApproved, async (req, res) => {
  if (req.isChild && String(req.childId) !== String(req.params.id)) {
    return res.status(403).json({ error: 'Kids can only change their own avatar' })
  }
  const { avatar } = req.body
  if (!AVATAR_SLUGS.has(avatar)) return res.status(400).json({ error: 'Invalid avatar' })
  try {
    const { rows } = await db.query(
      `UPDATE children SET avatar = $1 WHERE id = $2 AND user_id = $3 RETURNING id, name, avatar`,
      [avatar, req.params.id, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Child not found' })
    res.json({ child: rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to update avatar' })
  }
})

// Child sessions get their own record from /api/auth/me — every other route
// here is family administration, so the rest of the router is parent-only.
router.use(requireParent)
router.use(requireApproved)

// GET /api/children
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, name, theme, coins, total_earned, hearts, avatar, username, age FROM children WHERE user_id = $1 ORDER BY id',
      [req.userId]
    )
    res.json({ children: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch children' })
  }
})

// POST /api/children
router.post('/', async (req, res) => {
  const { name, theme, avatar, pin } = req.body
  if (!name) return res.status(400).json({ error: 'Name required' })
  const pinValid = typeof pin === 'string' && /^\d{4}$/.test(pin)
  if (pin && !pinValid) return res.status(400).json({ error: 'PIN must be exactly 4 digits' })
  try {
    const username = pinValid ? name.trim().toLowerCase().replace(/\s+/g, '') : null
    const pinHash = pinValid ? await bcrypt.hash(pin, 10) : null
    const { rows } = await db.query(
      `INSERT INTO children (user_id, name, theme, avatar, username, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, theme, coins, total_earned, hearts, avatar, username`,
      [req.userId, name, theme || 'minecraft', avatar || '⭐', username, pinHash]
    )
    res.status(201).json({ child: rows[0] })
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'usernameTaken' })
    console.error(err)
    res.status(500).json({ error: 'Failed to create child' })
  }
})

// PUT /api/children/:id
// Renaming also renames the kid's login name (username), so the kid logs in
// with the new name. The PIN is not touched here.
router.put('/:id', requireParent, async (req, res) => {
  const { name, theme, avatar } = req.body
  const cleanName = typeof name === 'string' ? name.trim() : null
  if (name !== undefined && !cleanName) return res.status(400).json({ error: 'Name required' })
  const username = cleanName ? cleanName.toLowerCase().replace(/\s+/g, '') : null
  try {
    const { rows } = await db.query(
      `UPDATE children SET
        name = COALESCE($1, name),
        theme = COALESCE($2, theme),
        avatar = COALESCE($3, avatar),
        username = CASE WHEN $4::text IS NOT NULL AND username IS NOT NULL THEN $4 ELSE username END
       WHERE id = $5 AND user_id = $6
       RETURNING id, name, theme, coins, total_earned, hearts, avatar, username`,
      [cleanName, theme, avatar, username, req.params.id, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Child not found' })
    res.json({ child: rows[0] })
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'usernameTaken' })
    console.error(err)
    res.status(500).json({ error: 'Failed to update child' })
  }
})

// DELETE /api/children/:id
router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM children WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    )
    if (!rowCount) return res.status(404).json({ error: 'Child not found' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to delete child' })
  }
})

// PUT /api/children/:id/credentials — parent sets/resets a kid's login PIN.
// The kid logs in with their own name + a 4-digit PIN (spec: "Who's joining
// the quest?"); the username is just that name, slugified, not something a
// parent types separately.
router.put('/:id/credentials', requireParent, async (req, res) => {
  const { pin } = req.body
  if (typeof pin !== 'string' || !/^\d{4}$/.test(pin)) {
    return res.status(400).json({ error: 'PIN must be exactly 4 digits' })
  }

  try {
    const hash = await bcrypt.hash(pin, 10)
    const { rows } = await db.query(
      `UPDATE children SET
        username = COALESCE(username, lower(regexp_replace(name, '\\s+', '', 'g'))),
        password_hash = $1
       WHERE id = $2 AND user_id = $3
       RETURNING id, name, username`,
      [hash, req.params.id, req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Child not found' })
    res.json({ child: rows[0] })
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'usernameTaken' })
    console.error(err)
    res.status(500).json({ error: 'Failed to update credentials' })
  }
})

module.exports = router
