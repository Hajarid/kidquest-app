import React, { useMemo, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { Search, Trash2, X } from 'lucide-react'
import { LOG_ICONS, formatLogEntry } from './activityFormat'

// Filter type → backend log types it covers (§2.6)
const TYPE_GROUPS = {
  submitted: ['task_submitted'],
  approved:  ['task_approved'],
  rejected:  ['task_rejected'],
  adjusted:  ['coins_added', 'coins_deducted', 'coins_set'],
  redeemed:  ['reward_redeemed'],
}

// "Today" / "Yesterday" / weekday + date for any older day, using browser locale.
function dayLabel(dateStr, t) {
  const d = new Date(dateStr)
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1)
  const ds = d.toISOString().slice(0, 10)
  if (ds === today.toISOString().slice(0, 10))     return t('activity.today')
  if (ds === yesterday.toISOString().slice(0, 10)) return t('activity.yesterday')
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

const PAGE_SIZE = 60
const muted   = { color: 'var(--color-text-muted)' }
const body    = { color: 'var(--color-text-body)' }
const primary = { color: 'var(--color-text-primary)' }
const select  = {
  background: 'var(--color-bg-card-elev)',
  color: 'var(--color-text-body)',
  border: '1px solid var(--color-accent-soft)',
}

export default function ActivityLog() {
  const { activityLog, children, deleteActivityEntry } = useApp()
  const { t } = useLang()
  const [kidFilter, setKidFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [confirmId, setConfirmId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const handleDelete = async (id) => {
    setDeletingId(id)
    try {
      await deleteActivityEntry(id)
    } catch {
      // leave the entry in place — the user can retry
    } finally {
      setDeletingId(null)
      setConfirmId(null)
    }
  }

  const filtered = useMemo(() => {
    const allowedTypes = typeFilter === 'all' ? null : new Set(TYPE_GROUPS[typeFilter] || [])
    const q = search.trim().toLowerCase()
    return activityLog.filter(e => {
      if (kidFilter !== 'all' && String(e.child_name) !== kidFilter) return false
      if (allowedTypes && !allowedTypes.has(e.type)) return false
      if (q && !formatLogEntry(e, t).toLowerCase().includes(q)) return false
      return true
    })
  }, [activityLog, kidFilter, typeFilter, search, t])

  const limited = filtered.slice(0, PAGE_SIZE)

  // Group by ISO day, keep insertion order (activityLog is desc by created_at).
  const groups = useMemo(() => {
    const out = []
    const idx = new Map()
    for (const entry of limited) {
      const key = new Date(entry.created_at).toISOString().slice(0, 10)
      if (!idx.has(key)) { idx.set(key, out.length); out.push({ key, entries: [] }) }
      out[idx.get(key)].entries.push(entry)
    }
    return out
  }, [limited])

  if (activityLog.length === 0) {
    return (
      <div className="parent-card p-6 text-center">
        <p style={muted}>{t('activity.none')}</p>
        <p className="text-sm mt-1" style={{ ...muted, opacity: 0.7 }}>{t('activity.hint')}</p>
      </div>
    )
  }

  return (
    <div className="parent-card p-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="relative flex-1 min-w-[140px]">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" style={muted} />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder={t('activity.search')}
            className="w-full ps-9 pe-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
            style={select} />
        </div>
        <select value={kidFilter} onChange={e => setKidFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]" style={select}>
          <option value="all">{t('activity.allKids')}</option>
          {children.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]" style={select}>
          <option value="all">{t('activity.allTypes')}</option>
          <option value="submitted">{t('activity.typeSubmitted')}</option>
          <option value="approved">{t('activity.typeApproved')}</option>
          <option value="rejected">{t('activity.typeRejected')}</option>
          <option value="adjusted">{t('activity.typeAdjusted')}</option>
          <option value="redeemed">{t('activity.typeRedeemed')}</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-center py-8" style={muted}>{t('activity.noMatch')}</p>
      ) : (
        <div className="max-h-[28rem] overflow-y-auto pr-2 space-y-5">
          {groups.map(g => (
            <div key={g.key}>
              <h4 className="text-xs font-bold uppercase tracking-wider mb-2 sticky top-0 py-1"
                style={{ ...muted, background: 'var(--color-bg-card)' }}>
                {dayLabel(g.key, t)} <span className="ms-2" style={{ opacity: 0.6 }}>· {g.entries.length}</span>
              </h4>
              <div className="space-y-3">
                {g.entries.map(entry => {
                  const config = LOG_ICONS[entry.type] || LOG_ICONS.duty_created
                  const Icon = config.icon
                  return (
                    <div key={entry.id} className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                        style={{ background: config.bg }}>
                        <Icon className="w-4 h-4" style={{ color: config.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm" style={body}>{formatLogEntry(entry, t)}</p>
                        <p className="text-xs" style={{ ...muted, opacity: 0.7 }}>
                          {new Date(entry.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      {confirmId === entry.id ? (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button type="button" onClick={() => handleDelete(entry.id)} disabled={deletingId === entry.id}
                            className="text-xs font-bold px-2 py-1 rounded-lg"
                            style={{ background: 'var(--color-danger)', color: '#fff' }}>
                            {t('activity.confirmDelete')}
                          </button>
                          <button type="button" onClick={() => setConfirmId(null)}
                            className="p-1 rounded-lg" style={muted} aria-label={t('activity.cancelDelete')}>
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setConfirmId(entry.id)}
                          className="p-1.5 rounded-lg flex-shrink-0"
                          style={muted} aria-label={t('activity.delete')} title={t('activity.delete')}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
          {filtered.length > PAGE_SIZE && (
            <p className="text-xs text-center pt-1" style={muted}>… showing first {PAGE_SIZE} of {filtered.length}</p>
          )}
        </div>
      )}
    </div>
  )
}
