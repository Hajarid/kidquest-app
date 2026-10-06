const { Pool } = require('pg')

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('sslmode=require')
    ? { rejectUnauthorized: false }
    : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  // German copy shares the Postgres instance with the original project but
  // lives in its own schema, so the two never see each other's data.
  options: '-c search_path=de',
})

// Without this, an error on an idle client (e.g. Postgres restart) is an
// unhandled 'error' event and crashes the whole process.
pool.on('error', (err) => {
  console.error('pg pool idle client error', err.message)
})

module.exports = pool
