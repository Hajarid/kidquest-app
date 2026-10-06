-- Lets a PlayRule target either currency: coins (existing behavior) or the
-- Freundlichkeit hearts. Default keeps every existing rule behaving exactly
-- as before.
ALTER TABLE playrules ADD COLUMN IF NOT EXISTS currency VARCHAR(10) NOT NULL DEFAULT 'coin';
