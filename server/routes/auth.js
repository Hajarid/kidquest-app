const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const db = require('../db')
const { requireAuth, requireParent } = require('../middleware/auth')
const rateLimit = require('../middleware/rateLimit')

// Brute-force protection on the credential endpoints (per IP; the PIN
// endpoints have their own per-user tracker below).
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 })
const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10 })

// Recovery code: 5 groups of 4 hex chars, e.g. "A1B2-C3D4-E5F6-7890-ABCD".
function makeRecoveryCode() {
  return crypto.randomBytes(10).toString('hex').toUpperCase().match(/.{1,4}/g).join('-')
}
const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '')

const router = express.Router()

// Categories now follow the thesis spec's Quest Card model: Essential /
// Power-Up / Kindness (§4), not time-of-day. `category` (time-of-day) is kept
// alongside for now so nothing that still reads it breaks; `quest_category`
// is the one the new UI groups by. Kindness Quests also grant bonus hearts.
// Matches the illustrated Quest Card set exactly (src/data/questCardArt.js)
// so a fresh family's Quest Deck shows real card art from day one, not a mix
// of art and generic icons. A parent can still add plain-icon duties later.
// German-only build — seed data has one language (see translations.js).
const DEFAULT_DUTIES = [
  { name: 'Hausaufgaben', icon: '✏️', coins: 1, category: 'afternoon', questCategory: 'essential', approvalRequired: true },
  { name: 'Zähne putzen', icon: '🪥', coins: 1, category: 'morning', questCategory: 'essential' },
  { name: 'Schultasche packen', icon: '🎒', coins: 1, category: 'evening', questCategory: 'essential' },
  { name: 'Abwasch machen', icon: '🍽️', coins: 2, category: 'evening', questCategory: 'powerup' },
  { name: 'Haustier füttern', icon: '🐾', coins: 2, category: 'evening', questCategory: 'powerup', approvalRequired: true },
  { name: 'Geschwister helfen', icon: '🤝', coins: 1, category: 'afternoon', questCategory: 'kindness', hearts: 10, approvalRequired: true },
]

// Starter Rule Book (spec §17-21) — reusable family rules for spontaneous
// behavior, not scheduled quests. Seeded so a new family sees the concept
// immediately instead of an empty Manage tab.
const DEFAULT_PLAYRULES = [
  { title: 'Anderen helfen', effect: 5, makeItRight: false, reason: null, recoverAmount: 0 },
  { title: 'Ehrlichkeit', effect: 5, makeItRight: false, reason: null, recoverAmount: 0 },
  { title: 'Eine vereinbarte Regel gebrochen', effect: -10, makeItRight: true,
    reason: 'Eine Familienabsprache wurde nicht eingehalten.', recoverAmount: 5 },
]

function makeParentToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30d' })
}

function makeChildToken(childId, userId) {
  return jwt.sign({ childId, userId }, process.env.JWT_SECRET, { expiresIn: '30d' })
}

// A parent has "set" their PIN once it's no longer the factory default. Used to
// drive the mandatory first-run PIN flow (02-screen-specs.md §2.5) without a
// schema change. The PIN value itself is never sent to the client.
// PINs are stored as bcrypt hashes (migrate-v3 widened the column); a bcrypt
// hash can never equal '1234', so this stays correct for hashed values.
function isPinSet(pin) {
  return pin != null && pin !== '1234'
}

const hashPin = (pin) => bcrypt.hash(String(pin), 10)

// Verify a PIN against the stored value: bcrypt hash normally, with a
// plaintext fallback for rows created before migrate-v3 (upgraded lazily
// in /verify-pin on first successful check).
async function checkPin(stored, pin) {
  if (stored == null) return false
  if (stored.startsWith('$2')) return bcrypt.compare(String(pin), stored)
  return stored === String(pin)
}

// POST /api/auth/register
router.post('/register', registerLimiter, async (req, res) => {
  const { email, password, familyName, children: childrenData } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })

  // One transaction: a failure mid-seed must never strand a half-created
  // account (user row without duties/rewards/children) and burn the email.
  const client = await db.connect()
  try {
    const hash = await bcrypt.hash(password, 10)
    await client.query('BEGIN')

    // Local development skips the approval gate, and so does any deployment
    // that sets AUTO_APPROVE=true (the thesis version). Otherwise production
    // requires an admin to approve every signup.
    const autoApprove = process.env.AUTO_APPROVE === 'true' || process.env.NODE_ENV !== 'production'
    const { rows } = await client.query(
      'INSERT INTO users (email, password_hash, family_name, approved) VALUES ($1, $2, $3, $4) RETURNING id, email, family_name, approved',
      [email.toLowerCase().trim(), hash, familyName || null, autoApprove]
    )
    const user = rows[0]

    // Seed default duties (Quest Cards)
    const duties = DEFAULT_DUTIES
    const dutyValues = duties.map((d, i) =>
      `($1, $${i * 7 + 2}, $${i * 7 + 3}, $${i * 7 + 4}, $${i * 7 + 5}, $${i * 7 + 6}, $${i * 7 + 7}, $${i * 7 + 8})`
    ).join(', ')
    const dutyParams = duties.flatMap(d => [
      d.name, d.icon, d.coins, d.category, d.questCategory || 'essential', d.approvalRequired ?? false, d.hearts || 0,
    ])
    await client.query(
      `INSERT INTO duties (user_id, name, icon, coins, category, quest_category, approval_required, hearts) VALUES ${dutyValues}`,
      [user.id, ...dutyParams]
    )

    // No starter rewards: the parent picks them from the suggestions, so the
    // kid's shop starts empty.

    // Seed the starter Rule Book (PlayRules)
    const rules = DEFAULT_PLAYRULES
    const ruleValues = rules.map((r, i) =>
      `($1, $${i * 5 + 2}, $${i * 5 + 3}, $${i * 5 + 4}, $${i * 5 + 5}, $${i * 5 + 6})`
    ).join(', ')
    const ruleParams = rules.flatMap(r => [r.title, r.effect, r.makeItRight, r.reason, r.recoverAmount])
    await client.query(
      `INSERT INTO playrules (user_id, title, effect, make_it_right, reason, recover_amount) VALUES ${ruleValues}`,
      [user.id, ...ruleParams]
    )

    // Seed children from the enrollment wizard (name + PIN + age + chosen
    // avatar slug — the Figma flow no longer asks for a world/theme up front,
    // so every enrolled child starts on the default world and can be changed
    // later). The child's own name doubles as their login username (spec:
    // "Who's joining the quest?" collects a user name + PIN together); a
    // 4-digit PIN replaces the old parent-set password for kid login.
    // Falls back to two starter kids (no login credentials yet) if none
    // were provided.
    const AVATAR_SLUGS = new Set(['amongus', 'gamer', 'catpurple', 'fairy', 'catpink', 'minecraft', 'explorer', 'cinderella', 'fighter', 'trainer'])
    const THEME_KEYS = new Set(['minecraft', 'palace'])
    const kidsInput = Array.isArray(childrenData) && childrenData.length > 0
      ? childrenData
      : [{ name: 'Explorer', avatar: 'minecraft' }, { name: 'Princess', avatar: 'fairy' }]

    const kids = await Promise.all(kidsInput.map(async (c) => {
      const name = (c.name || '').trim() || 'Explorer'
      const pinValid = typeof c.pin === 'string' && /^\d{4}$/.test(c.pin)
      return {
        name,
        theme: THEME_KEYS.has(c.theme) ? c.theme : 'minecraft',
        avatar: AVATAR_SLUGS.has(c.avatar) ? c.avatar : 'minecraft',
        age: Number.isInteger(c.age) && c.age >= 7 && c.age <= 10 ? c.age : null,
        username: pinValid ? name.toLowerCase().replace(/\s+/g, '') : null,
        pinHash: pinValid ? await bcrypt.hash(c.pin, 10) : null,
      }
    }))

    const kidValues = kids.map((_, i) =>
      `($1, $${i * 6 + 2}, $${i * 6 + 3}, $${i * 6 + 4}, $${i * 6 + 5}, $${i * 6 + 6}, $${i * 6 + 7})`
    ).join(', ')
    const kidParams = kids.flatMap(k => [k.name, k.theme, k.avatar, k.age, k.username, k.pinHash])
    await client.query(
      `INSERT INTO children (user_id, name, theme, avatar, age, username, password_hash) VALUES ${kidValues}`,
      [user.id, ...kidParams]
    )

    await client.query('COMMIT')
    res.status(201).json({ token: makeParentToken(user.id), user: { ...user, pinSet: false } })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    if (err.code === '23505') {
      if (err.constraint && err.constraint.includes('username')) {
        return res.status(409).json({ error: 'usernameTaken', message: 'That child\'s name is already taken — try a small variation' })
      }
      return res.status(409).json({ error: 'Email already registered' })
    }
    console.error(err)
    res.status(500).json({ error: 'Registration failed' })
  } finally {
    client.release()
  }
})

// POST /api/auth/login  — parent login
router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' })

  try {
    const { rows } = await db.query(
      'SELECT id, email, password_hash, family_name, approved, is_admin, parent_pin FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    )
    const user = rows[0]
    if (!user) return res.status(401).json({ error: 'Invalid email or password' })

    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' })

    const { password_hash, parent_pin, ...safeUser } = user
    res.json({ token: makeParentToken(user.id), user: { ...safeUser, pinSet: isPinSet(parent_pin) } })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Login failed' })
  }
})

// POST /api/auth/child-login  — kid login
router.post('/child-login', loginLimiter, async (req, res) => {
  const { username, password } = req.body
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' })

  try {
    const { rows } = await db.query(
      `SELECT c.id, c.user_id, c.name, c.theme, c.coins, c.total_earned, c.hearts, c.avatar, c.age, c.password_hash,
              u.approved, u.family_name
       FROM children c
       JOIN users u ON u.id = c.user_id
       WHERE c.username = $1 AND c.password_hash IS NOT NULL`,
      [username.toLowerCase().trim()]
    )
    const child = rows[0]
    if (!child) return res.status(401).json({ error: 'Invalid username or password' })

    const valid = await bcrypt.compare(password, child.password_hash)
    if (!valid) return res.status(401).json({ error: 'Invalid username or password' })

    if (!child.approved) {
      return res.status(403).json({ error: 'Account pending approval' })
    }

    const { password_hash, ...safeChild } = child
    res.json({
      token: makeChildToken(child.id, child.user_id),
      child: safeChild,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Login failed' })
  }
})

// GET /api/auth/me  — works for both parent and child tokens
router.get('/me', requireAuth, async (req, res) => {
  try {
    if (req.isChild) {
      const { rows } = await db.query(
        `SELECT c.id, c.user_id, c.name, c.theme, c.coins, c.total_earned, c.hearts, c.avatar, c.age, c.username,
                u.approved, u.family_name
         FROM children c
         JOIN users u ON u.id = c.user_id
         WHERE c.id = $1`,
        [req.childId]
      )
      if (!rows[0]) return res.status(404).json({ error: 'Child not found' })
      return res.json({ child: rows[0], isChild: true })
    }

    const { rows } = await db.query(
      'SELECT id, email, family_name, approved, is_admin, parent_pin FROM users WHERE id = $1',
      [req.userId]
    )
    if (!rows[0]) return res.status(404).json({ error: 'User not found' })
    const { parent_pin, ...u } = rows[0]
    res.json({ user: { ...u, pinSet: isPinSet(parent_pin) } })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch user' })
  }
})

// In-memory PIN attempt tracker (single-instance PM2 fork). userId -> {fails, lockUntil}.
const pinAttempts = new Map()

// POST /api/auth/verify-pin — server-side parent PIN check with rate limiting.
// The PIN value never leaves the server. 5 wrong → 30s lock, 10 wrong → 5min.
router.post('/verify-pin', requireAuth, requireParent, async (req, res) => {
  const { pin } = req.body
  if (!pin) return res.status(400).json({ error: 'PIN required' })

  const now = Date.now()
  const rec = pinAttempts.get(req.userId) || { fails: 0, lockUntil: 0 }
  if (now < rec.lockUntil) {
    return res.status(429).json({ error: 'Too many attempts', retryAfter: Math.ceil((rec.lockUntil - now) / 1000) })
  }

  try {
    const { rows } = await db.query('SELECT parent_pin FROM users WHERE id = $1', [req.userId])
    const stored = rows[0]?.parent_pin
    const valid = !!rows[0] && await checkPin(stored, pin)

    if (valid) {
      // Lazy-upgrade legacy plaintext PINs to bcrypt. The factory '1234' is
      // deliberately left alone — hashing it would flip pinSet to true and
      // skip the mandatory first-run setup flow.
      if (stored && !stored.startsWith('$2') && stored !== '1234') {
        await db.query('UPDATE users SET parent_pin = $1 WHERE id = $2', [await hashPin(pin), req.userId])
      }
      pinAttempts.delete(req.userId)
      return res.json({ valid: true })
    }

    rec.fails += 1
    if (rec.fails >= 10) rec.lockUntil = now + 5 * 60 * 1000
    else if (rec.fails >= 5) rec.lockUntil = now + 30 * 1000
    pinAttempts.set(req.userId, rec)
    const retryAfter = rec.lockUntil > now ? Math.ceil((rec.lockUntil - now) / 1000) : 0
    res.json({ valid: false, retryAfter })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'PIN verification failed' })
  }
})

// POST /api/auth/pin/setup — first-run: set the PIN AND mint a one-time recovery
// code. Returns the plaintext recovery code ONCE (only its bcrypt hash is stored).
router.post('/pin/setup', requireAuth, requireParent, async (req, res) => {
  const { pin } = req.body
  if (!pin || pin.length < 4) return res.status(400).json({ error: 'PIN must be at least 4 characters' })
  try {
    const recoveryCode = makeRecoveryCode()
    const hash = await bcrypt.hash(normCode(recoveryCode), 10)
    const pinHash = await hashPin(pin)
    try {
      await db.query('UPDATE users SET parent_pin = $1, recovery_code_hash = $2 WHERE id = $3',
        [pinHash, hash, req.userId])
      pinAttempts.delete(req.userId)
      return res.json({ success: true, recoveryCode })
    } catch (e) {
      if (e.code === '42703') { // recovery_code_hash column not migrated yet — degrade to PIN-only
        await db.query('UPDATE users SET parent_pin = $1 WHERE id = $2', [pinHash, req.userId])
        pinAttempts.delete(req.userId)
        return res.json({ success: true, recoveryCode: null })
      }
      throw e
    }
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to set PIN' })
  }
})

// POST /api/auth/pin/recover — forgot-PIN: verify the recovery code, then set a
// new PIN. Rate-limited like verify-pin to resist code guessing.
router.post('/pin/recover', requireAuth, requireParent, async (req, res) => {
  const { recoveryCode, newPin } = req.body
  if (!recoveryCode || !newPin || newPin.length < 4) {
    return res.status(400).json({ error: 'Recovery code and a 4-digit PIN are required' })
  }
  const now = Date.now()
  const rec = pinAttempts.get(req.userId) || { fails: 0, lockUntil: 0 }
  if (now < rec.lockUntil) {
    return res.status(429).json({ error: 'Too many attempts', retryAfter: Math.ceil((rec.lockUntil - now) / 1000) })
  }
  try {
    let rows
    try {
      ({ rows } = await db.query('SELECT recovery_code_hash FROM users WHERE id = $1', [req.userId]))
    } catch (e) {
      if (e.code === '42703') return res.status(400).json({ error: 'Recovery is not available yet' })
      throw e
    }
    const hash = rows[0]?.recovery_code_hash
    const ok = hash && await bcrypt.compare(normCode(recoveryCode), hash)
    if (!ok) {
      rec.fails += 1
      if (rec.fails >= 10) rec.lockUntil = now + 5 * 60 * 1000
      else if (rec.fails >= 5) rec.lockUntil = now + 30 * 1000
      pinAttempts.set(req.userId, rec)
      return res.status(400).json({ error: 'Invalid recovery code' })
    }
    // Rotate: new PIN + fresh recovery code (old code is now spent).
    const recoveryCodeNew = makeRecoveryCode()
    const newHash = await bcrypt.hash(normCode(recoveryCodeNew), 10)
    await db.query('UPDATE users SET parent_pin = $1, recovery_code_hash = $2 WHERE id = $3',
      [await hashPin(newPin), newHash, req.userId])
    pinAttempts.delete(req.userId)
    res.json({ success: true, recoveryCode: recoveryCodeNew })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Recovery failed' })
  }
})

// PUT /api/auth/pin
router.put('/pin', requireAuth, requireParent, async (req, res) => {
  const { pin } = req.body
  if (!pin || pin.length < 4) return res.status(400).json({ error: 'PIN must be at least 4 characters' })
  try {
    await db.query('UPDATE users SET parent_pin = $1 WHERE id = $2', [await hashPin(pin), req.userId])
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to update PIN' })
  }
})

// GET /api/auth/export — full family data export (GDPR Art. 20 portability).
// Parent-only; returns everything we hold about the family as JSON.
router.get('/export', requireAuth, requireParent, async (req, res) => {
  try {
    const uid = req.userId
    const [user, children, duties, rewards, redemptions, activity] = await Promise.all([
      db.query('SELECT id, email, family_name, approved, created_at FROM users WHERE id = $1', [uid]),
      db.query('SELECT id, name, theme, coins, total_earned, hearts, avatar, username, created_at FROM children WHERE user_id = $1', [uid]),
      db.query('SELECT id, name, icon, coins, recurring, category, created_at FROM duties WHERE user_id = $1', [uid]),
      db.query('SELECT id, name, icon, cost, category, created_at FROM rewards WHERE user_id = $1', [uid]),
      db.query(`SELECT r.id, r.child_id, r.reward_name, r.cost, r.redeemed_at, r.given
                FROM redemptions r JOIN children c ON c.id = r.child_id WHERE c.user_id = $1`, [uid]),
      db.query('SELECT id, child_id, type, details, created_at FROM activity_log WHERE user_id = $1 ORDER BY created_at', [uid]),
    ])
    res.setHeader('Content-Disposition', 'attachment; filename="kidquest-export.json"')
    res.json({
      exportedAt: new Date().toISOString(),
      account: user.rows[0],
      children: children.rows,
      duties: duties.rows,
      rewards: rewards.rows,
      redemptions: redemptions.rows,
      activity: activity.rows,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Export failed' })
  }
})

// DELETE /api/auth/account — permanent erasure of the account and ALL family
// data (COPPA / GDPR right to erasure). ON DELETE CASCADE removes children,
// duties, rewards, assignments, redemptions and activity with the user row.
router.delete('/account', requireAuth, requireParent, async (req, res) => {
  try {
    const { rowCount } = await db.query('DELETE FROM users WHERE id = $1', [req.userId])
    if (!rowCount) return res.status(404).json({ error: 'Account not found' })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Account deletion failed' })
  }
})

module.exports = router
