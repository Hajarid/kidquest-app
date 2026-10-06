const express = require('express')
const { requireAuth, requireParent, requireApproved } = require('../middleware/auth')
const router = express.Router()
router.use(requireAuth, requireParent, requireApproved)
router.post(['/adjust', '/set'], (req, res) => res.status(409).json({
  code: 'RULE_REQUIRED', error: 'Münzen können nur über eine festgelegte PlayRule geändert werden.',
}))
module.exports = router
