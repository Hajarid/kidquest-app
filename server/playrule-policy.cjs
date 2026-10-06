const CURRENCIES = new Set(['coin', 'heart'])

function validateRule(rule) {
  if (typeof rule.title !== 'string' || !rule.title.trim() || rule.title.trim().length > 200) return 'Bitte gib eine kurze Regel an (maximal 200 Zeichen).'
  if (rule.currency != null && !CURRENCIES.has(rule.currency)) return 'Ungültige Währung.'
  if (!Number.isInteger(rule.effect) || rule.effect === 0 || Math.abs(rule.effect) > 1000) return 'Bitte wähle zwischen 1 und 1000.'
  if (typeof rule.makeItRight !== 'boolean') return 'Ungültige Wiedergutmachung.'
  if (!Number.isInteger(rule.recoverAmount) || rule.recoverAmount < 0 || rule.recoverAmount > Math.abs(rule.effect)) return 'Die Rückgabe darf nicht größer als der Abzug sein.'
  if (rule.makeItRight && rule.effect > 0) return 'Wiedergutmachung gehört nur zu einem Abzug.'
  if (rule.makeItRight && rule.currency === 'heart') return 'Wiedergutmachung gibt es nur für Münzen.'
  if (rule.reason != null && (typeof rule.reason !== 'string' || rule.reason.length > 300)) return 'Die Erklärung darf maximal 300 Zeichen enthalten.'
  return null
}
function ruleChange(balance, effect, recovery) {
  const after = Math.max(0, balance + effect)
  const actual = after - balance
  return { before: balance, after, actual, recovery: Math.min(Math.max(0, recovery || 0), Math.max(0, -actual)) }
}
module.exports = { validateRule, ruleChange }
