-- KidQuest v2 Migration
-- Adds: admin approval, child accounts

-- Admin approval for new signups
ALTER TABLE users ADD COLUMN IF NOT EXISTS approved BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- Child login credentials
ALTER TABLE children ADD COLUMN IF NOT EXISTS username VARCHAR(50) UNIQUE;
ALTER TABLE children ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);

-- Index for child login lookups
CREATE INDEX IF NOT EXISTS idx_children_username ON children(username) WHERE username IS NOT NULL;
