-- KidQuest/Questlings v3 Migration (2026-07)
-- Adds: DB-level coin floor, bcrypt-sized parent_pin column, push column
-- (previously only documented as a manual ALTER in routes/push.js).
-- Idempotent: safe to re-run.

-- parent_pin now stores a bcrypt hash (60 chars); legacy plaintext values are
-- upgraded lazily on first successful verify (see routes/auth.js).
ALTER TABLE users ALTER COLUMN parent_pin TYPE VARCHAR(255);

-- Web push subscriptions (formalizes the manual handoff step).
ALTER TABLE users ADD COLUMN IF NOT EXISTS web_push_subscriptions JSONB DEFAULT '[]'::jsonb;

-- Coins can never go negative, whatever the application layer does.
-- Repair any existing negative balances first so the constraint can apply.
UPDATE children SET coins = 0 WHERE coins < 0;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'children_coins_non_negative'
  ) THEN
    ALTER TABLE children ADD CONSTRAINT children_coins_non_negative CHECK (coins >= 0);
  END IF;
END
$$;
