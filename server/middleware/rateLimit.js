// Minimal fixed-window rate limiter, keyed by client IP + route. In-memory is
// correct here: PM2 runs a single fork instance (same constraint as the PIN
// attempt tracker in routes/auth.js). Requires app.set('trust proxy', 1) so
// req.ip is the real client behind nginx/Cloudflare.
function rateLimit({ windowMs = 15 * 60 * 1000, max = 20 } = {}) {
  const hits = new Map()
  setInterval(() => {
    const now = Date.now()
    for (const [k, v] of hits) if (now > v.reset) hits.delete(k)
  }, windowMs).unref()

  return (req, res, next) => {
    const key = `${req.ip}:${req.baseUrl}${req.path}`
    const now = Date.now()
    let rec = hits.get(key)
    if (!rec || now > rec.reset) {
      rec = { count: 0, reset: now + windowMs }
      hits.set(key, rec)
    }
    rec.count++
    if (rec.count > max) {
      res.set('Retry-After', String(Math.ceil((rec.reset - now) / 1000)))
      return res.status(429).json({ error: 'Too many attempts, try again later' })
    }
    next()
  }
}

module.exports = rateLimit
