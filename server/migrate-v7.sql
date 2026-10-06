-- Lets a parent assign a duty to specific kids. A duty with no rows here
-- applies to every child, so every existing duty keeps its current behavior.
CREATE TABLE IF NOT EXISTS duty_children (
  duty_id INTEGER NOT NULL REFERENCES duties(id) ON DELETE CASCADE,
  child_id INTEGER NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  PRIMARY KEY (duty_id, child_id)
);
