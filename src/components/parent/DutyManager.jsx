import React, { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { Plus, Trash2, Edit3, Save, X, Lock, Unlock } from 'lucide-react'
import { Coin, HeartCoin } from '../common/Currency'
import { SUGGESTED_TASK_NAMES } from '../../data/questCardArt'

const EMOJI_OPTIONS = ['🛏️', '🪥', '🥣', '🧸', '🍽️', '📖', '✏️', '🎒', '🧹', '🐕', '🌱', '💪', '🎨', '🎵', '🙏', '🤝', '👕', '🧺']

const muted   = { color: 'var(--color-text-muted)' }
const body    = { color: 'var(--color-text-body)' }
const primary = { color: 'var(--color-text-primary)' }
const accentButton = {
  background: 'var(--color-accent)',
  color: 'var(--color-bg-page)',
}
const ghostButton = {
  background: 'var(--color-bg-card-elev)',
  color: 'var(--color-text-body)',
  border: '1px solid var(--color-accent-soft)',
}
const inputStyle = {
  background: 'var(--color-bg-card-elev)',
  color: 'var(--color-text-body)',
  border: '1px solid var(--color-accent-soft)',
}

const QUEST_CATEGORIES = ['essential', 'powerup', 'kindness']
const CATEGORY_DEFAULTS = {
  essential: { coins: 1, hearts: 0 },
  powerup: { coins: 2, hearts: 0 },
  kindness: { coins: 1, hearts: 1 },
}
const DEFAULT_FORM = { name: '', icon: '⭐', recurring: true, category: 'morning', approvalRequired: false, questCategory: 'essential', childIds: [], ...CATEGORY_DEFAULTS.essential }

export default function DutyManager() {
  const { duties, addDuty, updateDuty, removeDuty, children } = useApp()
  const { t } = useLang()
  const [showAdd, setShowAdd] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(DEFAULT_FORM)

  const handleAdd = () => {
    if (!form.name.trim()) return
    addDuty(form)
    setForm(DEFAULT_FORM)
    setShowAdd(false)
  }
  const handleUpdate = (dutyId) => { updateDuty(dutyId, form); setEditingId(null) }
  const startEdit = (duty) => {
    setForm({
      name: duty.name, icon: duty.icon, coins: duty.coins, recurring: duty.recurring, category: duty.category,
      questCategory: duty.quest_category || 'essential', approvalRequired: duty.approval_required ?? true, hearts: duty.hearts || 0,
      childIds: duty.child_ids || [],
    })
    setEditingId(duty.id)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg" style={primary}>{t('duty.title')}</h3>
        <button
          onClick={() => { setShowAdd(!showAdd); setEditingId(null) }}
          className="parent-btn flex items-center gap-2 px-4 py-2 text-sm font-bold"
          style={accentButton}
        >
          <Plus className="w-4 h-4" /> {t('duty.add')}
        </button>
      </div>

      {(showAdd || editingId) && (
        <div className="parent-card p-4 mb-4 animate-slide-up" style={{ borderColor: 'var(--color-accent)' }}>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium block mb-1" style={muted}>{t('duty.taskName')}</label>
              <div className="max-h-64 overflow-y-auto rounded-xl py-1" style={inputStyle}>
                {SUGGESTED_TASK_NAMES.map(name => (
                  <label key={name} className="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer select-none" style={body}>
                    <input type="radio" name="duty-suggestion" value={name} checked={form.name === name}
                      onChange={() => setForm({ ...form, name })}
                      className="w-4 h-4 accent-[color:var(--color-accent)]" />
                    {name}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium block mb-1" style={muted}>{t('duty.icon')}</label>
              <div className="flex flex-wrap gap-1">
                {EMOJI_OPTIONS.map(emoji => {
                  const active = form.icon === emoji
                  return (
                    <button key={emoji} onClick={() => setForm({ ...form, icon: emoji })}
                      className="w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-all"
                      style={{
                        background: active ? 'var(--color-accent-soft)' : 'transparent',
                        boxShadow: active ? '0 0 0 2px var(--color-accent)' : 'none',
                        transform: active ? 'scale(1.10)' : 'none',
                      }}>
                      {emoji}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex gap-3 flex-wrap">
              <div>
                <label className="text-sm font-medium block mb-1" style={muted}>{t('duty.coins')}</label>
                <input type="number" min="1" max="50" value={form.coins}
                  onChange={e => setForm({ ...form, coins: parseInt(e.target.value) || 1 })}
                  className="w-20 px-3 py-2 rounded-xl text-sm text-center focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                  style={inputStyle} />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1" style={muted}>{t('duty.questCategory')}</label>
                <select value={form.questCategory} onChange={e => setForm({ ...form, questCategory: e.target.value, ...CATEGORY_DEFAULTS[e.target.value] })}
                  className="px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                  style={inputStyle}>
                  {QUEST_CATEGORIES.map(c => <option key={c} value={c}>{t(`quest.cat${c[0].toUpperCase()}${c.slice(1)}`)}</option>)}
                </select>
              </div>
              {form.questCategory === 'kindness' && (
                <div>
                  <label className="text-sm font-medium block mb-1" style={muted}>{t('duty.hearts')}</label>
                  <input type="number" min="0" max="100" value={form.hearts}
                    onChange={e => setForm({ ...form, hearts: parseInt(e.target.value) || 0 })}
                    className="w-20 px-3 py-2 rounded-xl text-sm text-center focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                    style={inputStyle} />
                </div>
              )}
            </div>

            {children.length > 1 && (
              <div>
                <label className="text-sm font-medium block mb-1" style={muted}>{t('duty.forWhom')}</label>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => setForm({ ...form, childIds: [] })}
                    className="px-3 py-1.5 rounded-full text-sm font-semibold"
                    style={form.childIds.length === 0 ? accentButton : ghostButton}>
                    {t('duty.allKids')}
                  </button>
                  {children.map(c => {
                    const on = form.childIds.includes(c.id)
                    return (
                      <button key={c.id} type="button"
                        onClick={() => setForm({ ...form, childIds: on ? form.childIds.filter(id => id !== c.id) : [...form.childIds, c.id] })}
                        className="px-3 py-1.5 rounded-full text-sm font-semibold"
                        style={on ? accentButton : ghostButton}>
                        {c.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 text-sm cursor-pointer select-none" style={body}>
              <input type="checkbox" checked={form.approvalRequired}
                onChange={e => setForm({ ...form, approvalRequired: e.target.checked })}
                className="w-4 h-4 accent-[color:var(--color-accent)]" />
              {t('duty.approvalRequired')}
            </label>

            <div className="flex gap-2 pt-2">
              {editingId ? (
                <button onClick={() => handleUpdate(editingId)}
                  className="parent-btn px-4 py-2 text-sm font-bold flex items-center gap-1" style={accentButton}>
                  <Save className="w-4 h-4" /> {t('duty.save')}
                </button>
              ) : (
                <button onClick={handleAdd}
                  className="parent-btn px-4 py-2 text-sm font-bold flex items-center gap-1" style={accentButton}>
                  <Plus className="w-4 h-4" /> {t('duty.addBtn')}
                </button>
              )}
              <button onClick={() => { setShowAdd(false); setEditingId(null) }}
                className="parent-btn px-4 py-2 text-sm flex items-center gap-1" style={ghostButton}>
                <X className="w-4 h-4" /> {t('duty.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {duties.map(duty => (
          <div key={duty.id} className="parent-card p-3 flex items-center gap-3">
            <span className="text-2xl">{duty.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate" style={body}>{duty.name}</p>
              <p className="text-xs flex items-center gap-1.5" style={muted}>
                {t(`quest.cat${(duty.quest_category || 'essential').replace(/^./, c => c.toUpperCase())}`)}
                {duty.approval_required === false
                  ? <Unlock className="w-3 h-3" />
                  : <Lock className="w-3 h-3" />}
                {duty.hearts > 0 && <span className="inline-flex items-center gap-0.5">· <HeartCoin size={22} />{duty.hearts}</span>}
              </p>
              {children.length > 1 && (
                <p className="text-xs mt-0.5" style={muted}>
                  {duty.child_ids?.length
                    ? children.filter(c => duty.child_ids.includes(c.id)).map(c => c.name).join(', ')
                    : t('duty.allKids')}
                </p>
              )}
            </div>
            <span className="text-sm font-semibold px-2 py-1 rounded-lg inline-flex items-center gap-1"
              style={{ color: 'var(--color-accent-text)', background: 'var(--color-accent-soft)' }}>
              +{duty.coins} <Coin size={17} category={duty.quest_category} />
            </span>
            <button onClick={() => startEdit(duty)}
              className="p-2 rounded-lg transition-colors hover:bg-[color:var(--color-accent-soft)]" aria-label={t('duty.save')}>
              <Edit3 className="w-4 h-4" style={muted} />
            </button>
            <button onClick={() => removeDuty(duty.id)}
              className="p-2 rounded-lg transition-colors hover:bg-[rgba(248,113,113,0.15)]" aria-label="delete">
              <Trash2 className="w-4 h-4" style={{ color: 'var(--color-danger)' }} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
