const jwt = require('jsonwebtoken')

function requireAuth(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authenticated' })
  }
  const token = header.slice(7)
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    req.userId = payload.userId
    req.childId = payload.childId || null
    req.isChild = !!payload.childId
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

function requireParent(req, res, next) {
  if (req.isChild) {
    return res.status(403).json({ error: 'Parent access required' })
  }
  next()
}

// Blocks unapproved accounts at the API layer (the React WaitingApproval gate
// is UX only). Child tokens carry the family's userId, so one lookup covers
// both roles. Admins bypass so the owner account never locks itself out.
function requireApproved(req, res, next) {
  if (process.env.AUTO_APPROVE === 'true') return next()
  const db = require('../db')
  db.query('SELECT approved, is_admin FROM users WHERE id = $1', [req.userId])
    .then(({ rows }) => {
      const u = rows[0]
      if (!u) return res.status(401).json({ error: 'Account not found' })
      if (!u.approved && !u.is_admin) {
        return res.status(403).json({ error: 'Account pending approval', code: 'PENDING_APPROVAL' })
      }
      next()
    })
    .catch(err => {
      console.error('requireApproved', err)
      res.status(500).json({ error: 'Authorization check failed' })
    })
}

module.exports = { requireAuth, requireParent, requireApproved }
