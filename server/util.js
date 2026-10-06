const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// The client sends its local date so "today" matches the family's clock, but
// it must never be trusted blindly (a forged date lets a kid mint assignments
// for arbitrary days). Accept only YYYY-MM-DD within 2 days of server time;
// anything else falls back to the server's UTC date.
function safeDate(candidate) {
  if (typeof candidate === 'string' && DATE_RE.test(candidate)) {
    const t = Date.parse(candidate + 'T00:00:00Z')
    if (!Number.isNaN(t) && Math.abs(t - Date.now()) < 2 * 24 * 60 * 60 * 1000 + 1) {
      return candidate
    }
  }
  return new Date().toISOString().split('T')[0]
}

// A duty with no duty_children rows applies to every child; otherwise only to
// the children listed. $1 = user id, $2 = child id.
const DUTIES_FOR_CHILD_SQL = `
  SELECT d.id FROM duties d
  WHERE d.user_id = $1 AND d.recurring = true
    AND (NOT EXISTS (SELECT 1 FROM duty_children dc WHERE dc.duty_id = d.id)
         OR EXISTS (SELECT 1 FROM duty_children dc WHERE dc.duty_id = d.id AND dc.child_id = $2))`

// $1 = user id, $2 = int[] of chosen child ids (empty = every child).
const CHILDREN_FOR_DUTY_SQL = `
  SELECT c.id FROM children c
  WHERE c.user_id = $1 AND (cardinality($2::int[]) = 0 OR c.id = ANY($2::int[]))`

module.exports = { safeDate, DUTIES_FOR_CHILD_SQL, CHILDREN_FOR_DUTY_SQL }
