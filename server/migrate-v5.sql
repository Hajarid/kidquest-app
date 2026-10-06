-- KidQuest/Questlings v5 Migration — Enrollment flow (Figma "Main Screen")
-- Adds the child's age, collected during enrollment (spec: "Who's joining the
-- quest?"). Idempotent — safe to re-run.

ALTER TABLE children ADD COLUMN IF NOT EXISTS age INTEGER;
