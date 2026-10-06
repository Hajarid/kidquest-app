-- KidQuest Database Schema
-- Run: psql -U kidquest -d kidquest -f schema.sql

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  family_name VARCHAR(100),
  parent_pin VARCHAR(10) DEFAULT '1234',
  recovery_code_hash VARCHAR(255),
  web_push_subscriptions JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS children (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  theme VARCHAR(20) DEFAULT 'minecraft',
  coins INTEGER DEFAULT 0,
  total_earned INTEGER DEFAULT 0,
  avatar VARCHAR(10),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS duties (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(200) NOT NULL,
  icon VARCHAR(10),
  coins INTEGER DEFAULT 1,
  recurring BOOLEAN DEFAULT true,
  category VARCHAR(20) DEFAULT 'morning',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_assignments (
  id SERIAL PRIMARY KEY,
  child_id INTEGER REFERENCES children(id) ON DELETE CASCADE,
  duty_id INTEGER REFERENCES duties(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  assigned_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  approved_at TIMESTAMP,
  UNIQUE(child_id, duty_id, date)
);

CREATE TABLE IF NOT EXISTS rewards (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(200) NOT NULL,
  icon VARCHAR(10),
  cost INTEGER DEFAULT 10,
  category VARCHAR(20) DEFAULT 'treat',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS redemptions (
  id SERIAL PRIMARY KEY,
  child_id INTEGER REFERENCES children(id) ON DELETE CASCADE,
  reward_id INTEGER REFERENCES rewards(id) ON DELETE CASCADE,
  reward_name VARCHAR(200),
  cost INTEGER NOT NULL,
  redeemed_at TIMESTAMP DEFAULT NOW(),
  given BOOLEAN DEFAULT false
);

CREATE TABLE IF NOT EXISTS activity_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  child_id INTEGER REFERENCES children(id) ON DELETE SET NULL,
  type VARCHAR(50) NOT NULL,
  details JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_assignments_child_date ON daily_assignments(child_id, date);
CREATE INDEX IF NOT EXISTS idx_activity_log_user ON activity_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_duties_user ON duties(user_id);
CREATE INDEX IF NOT EXISTS idx_rewards_user ON rewards(user_id);
