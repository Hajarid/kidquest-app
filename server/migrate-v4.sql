-- KidQuest/Questlings v4 Migration — Quest Card / PlayCard / PlayRule model
-- Adds the thesis spec's Quest categories (Essential / Power-Up / Kindness),
-- per-quest and per-PlayCard approval flags, kindness "hearts", and the
-- PlayRule / Make-It-Right repair flow. Idempotent — safe to re-run.

-- Duties become "Quest Cards": category + approval + kindness hearts.
ALTER TABLE duties ADD COLUMN IF NOT EXISTS quest_category VARCHAR(20) DEFAULT 'essential';
ALTER TABLE duties ADD COLUMN IF NOT EXISTS approval_required BOOLEAN DEFAULT true;
ALTER TABLE duties ADD COLUMN IF NOT EXISTS hearts INTEGER DEFAULT 0;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'duties_quest_category_check') THEN
    ALTER TABLE duties ADD CONSTRAINT duties_quest_category_check
      CHECK (quest_category IN ('essential','powerup','kindness'));
  END IF;
END $$;

-- Rewards become "PlayCards": unlock at a star threshold (existing `cost`
-- column is reused as that threshold), optionally gated by parent approval.
ALTER TABLE rewards ADD COLUMN IF NOT EXISTS approval_required BOOLEAN DEFAULT true;

-- Kindness Quest Cards can also grant bonus "hearts" (spec §14 dual reward).
ALTER TABLE children ADD COLUMN IF NOT EXISTS hearts INTEGER DEFAULT 0;

-- A PlayCard "use" can now be pending parent approval, not just given/not-given.
ALTER TABLE redemptions ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'used';
UPDATE redemptions SET status = 'used' WHERE status IS NULL;

-- PlayRules: reusable family rules applied when a real situation happens.
CREATE TABLE IF NOT EXISTS playrules (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  effect INTEGER NOT NULL DEFAULT 5,
  make_it_right BOOLEAN DEFAULT false,
  reason VARCHAR(300),
  recover_amount INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Repairs: one active Make-It-Right instance per PlayRule application.
-- status: active (consequence shown, no repair chosen yet) -> waiting
-- (child chose a repair action, needs parent review) -> resolved.
CREATE TABLE IF NOT EXISTS repairs (
  id SERIAL PRIMARY KEY,
  child_id INTEGER REFERENCES children(id) ON DELETE CASCADE,
  playrule_id INTEGER REFERENCES playrules(id) ON DELETE SET NULL,
  rule_title VARCHAR(200),
  cost INTEGER NOT NULL DEFAULT 0,
  recover_amount INTEGER NOT NULL DEFAULT 0,
  reason VARCHAR(300),
  chosen_label VARCHAR(200),
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  resolved_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_playrules_user ON playrules(user_id);
CREATE INDEX IF NOT EXISTS idx_repairs_child ON repairs(child_id);
CREATE INDEX IF NOT EXISTS idx_repairs_child_status ON repairs(child_id, status);
