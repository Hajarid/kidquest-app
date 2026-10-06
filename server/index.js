require('dotenv').config({ path: require('path').join(__dirname, '.env') })

// Refuse to boot with a missing or weak JWT secret — a guessable secret lets
// anyone forge tokens for any family.
const JWT_SECRET = process.env.JWT_SECRET || ''
if (JWT_SECRET.length < 32 || /change|secret|example|placeholder/i.test(JWT_SECRET)) {
  console.error('FATAL: JWT_SECRET must be at least 32 random characters (set it in server/.env).')
  process.exit(1)
}

const express = require('express')
const cors = require('cors')
const path = require('path')
const db = require('./db')

const authRoutes = require('./routes/auth')
const childrenRoutes = require('./routes/children')
const dutiesRoutes = require('./routes/duties')
const tasksRoutes = require('./routes/tasks')
const rewardsRoutes = require('./routes/rewards')
const coinsRoutes = require('./routes/coins')
const activityRoutes = require('./routes/activity')
const adminRoutes = require('./routes/admin')
const pushRoutes = require('./routes/push')
const playrulesRoutes = require('./routes/playrules')
const statsRoutes = require('./routes/stats')

const app = express()
const PORT = process.env.PORT || 5000

app.disable('x-powered-by')
app.set('trust proxy', 1) // behind nginx/Cloudflare — req.ip = real client IP for rate limiting

app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : 'http://localhost:3000',
  credentials: true,
}))
app.use(express.json({ limit: '100kb' }))

// Headers nginx doesn't already set (X-Frame-Options and X-Content-Type-Options
// are added there — duplicating them here would double the header values).
app.use((req, res, next) => {
  res.set('Referrer-Policy', 'no-referrer')
  res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  next()
})

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/children', childrenRoutes)
app.use('/api/duties', dutiesRoutes)
app.use('/api/tasks', tasksRoutes)
app.use('/api/rewards', rewardsRoutes)
app.use('/api/coins', coinsRoutes)
app.use('/api/activity-log', activityRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/push', pushRoutes)
app.use('/api/playrules', playrulesRoutes)
app.use('/api/stats', statsRoutes)

// Health check — includes a DB round-trip so uptime monitors catch database
// outages, not just a live process.
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1')
    res.json({ status: 'ok' })
  } catch (err) {
    console.error('health check db', err.message)
    res.status(503).json({ status: 'degraded', db: 'unreachable' })
  }
})

// Serve React frontend in production
if (process.env.NODE_ENV === 'production') {
  const buildPath = path.join(__dirname, '..', 'build')
  const NO_CACHE = new Set(['index.html', 'sw.js', 'manifest.webmanifest'])
  app.use(express.static(buildPath, {
    // Vite emits content-hashed filenames under /assets — cache those hard;
    // the entry documents must always revalidate or users run stale bundles.
    maxAge: '1y',
    immutable: true,
    setHeaders: (res, filePath) => {
      if (NO_CACHE.has(path.basename(filePath))) {
        res.setHeader('Cache-Control', 'no-cache')
      }
    },
  }))
  app.get('*', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache')
    res.sendFile(path.join(buildPath, 'index.html'))
  })
}

// Only reachable through the nginx/Cloudflare front — never directly on :5000.
app.listen(PORT, '127.0.0.1', () => {
  console.log(`KidQuest server running on 127.0.0.1:${PORT}`)
})
