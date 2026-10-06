import React, { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { childrenApi } from '../../api/children'
import { THEME_CHOICES, resolveTheme } from '../../data/themes'
import WorldEmblem from '../common/WorldEmblem'
import ChildAvatar, { AVATAR_OPTIONS } from '../common/ChildAvatar'
import { Pencil, Check, AlertCircle, Plus, Trash2, X } from 'lucide-react'

const muted   = { color: 'var(--color-text-muted)' }
const body    = { color: 'var(--color-text-body)' }
const primary = { color: 'var(--color-text-primary)' }
const accent  = { color: 'var(--color-accent)' }

const inputStyle = {
  background: 'var(--color-bg-card-elev)',
  color: 'var(--color-text-body)',
  border: '1px solid var(--color-accent-soft)',
}

export default function ChildAccounts() {
  const { children, refreshChildren } = useApp()
  const { t } = useLang()
  const [editingId, setEditingId] = useState(null)
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newTheme, setNewTheme] = useState(THEME_CHOICES[0].key)
  const [newAvatar, setNewAvatar] = useState(AVATAR_OPTIONS[0].slug)
  const [newPin, setNewPin] = useState('')
  const [addError, setAddError] = useState('')
  const [removingId, setRemovingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editAvatar, setEditAvatar] = useState(AVATAR_OPTIONS[0].slug)

  const startEdit = (child) => {
    setEditingId(child.id)
    setEditName(child.name)
    setEditAvatar(child.avatar || AVATAR_OPTIONS[0].slug)
    setPin('')
    setError(''); setSuccess('')
  }

  // The PIN is optional here: empty keeps the current PIN.
  const handleSave = async (childId) => {
    setError(''); setSuccess('')
    const cleanName = editName.trim()
    if (!cleanName) { setError(t('login.needChild')); return }
    if (pin && !/^\d{4}$/.test(pin)) { setError(t('enroll.needPin')); return }
    try {
      await childrenApi.update(childId, { name: cleanName, avatar: editAvatar })
      if (pin) await childrenApi.setPin(childId, pin)
      await refreshChildren()
      setSuccess(t('childAccounts.saved'))
      setEditingId(null)
    } catch (err) { setError(err.data?.error === 'usernameTaken' ? t('enroll.usernameTaken') : err.message) }
  }

  const handleCreate = async () => {
    setAddError('')
    if (!newName.trim()) { setAddError(t('login.needChild')); return }
    if (newPin && !/^\d{4}$/.test(newPin)) { setAddError(t('enroll.needPin')); return }
    try {
      const theme = resolveTheme(newTheme)
      await childrenApi.create({ name: newName.trim(), theme: theme.key, avatar: newAvatar, pin: newPin || undefined })
      await refreshChildren()
      setNewName(''); setNewTheme(THEME_CHOICES[0].key); setNewAvatar(AVATAR_OPTIONS[0].slug); setNewPin(''); setAdding(false)
      setSuccess(t('childAccounts.saved'))
    } catch (err) { setAddError(err.data?.error === 'usernameTaken' ? t('enroll.usernameTaken') : err.message) }
  }

  const handleRemove = async (childId) => {
    try {
      await childrenApi.remove(childId)
      await refreshChildren()
      setRemovingId(null)
    } catch (err) { setError(err.message) }
  }

  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-lg" style={primary}>{t('childAccounts.title')}</h3>
          <p className="text-sm mt-1" style={muted}>{t('childAccounts.hint')}</p>
        </div>
        <button
          onClick={() => { setAdding(a => !a); setAddError('') }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold shrink-0"
          style={{ background: 'var(--color-accent)', color: 'var(--color-bg-page)' }}
        >
          <Plus className="w-4 h-4" /> {t('childAccounts.addChild')}
        </button>
      </div>

      {adding && (
        <div className="parent-card p-4 mb-4 animate-slide-up">
          <p className="font-semibold mb-3" style={primary}>{t('childAccounts.addTitle')}</p>
          <input type="text" value={newName} onChange={e => setNewName(e.target.value)}
            placeholder={t('childAccounts.namePlaceholder')}
            className="w-full px-3 py-2 rounded-xl text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
            style={inputStyle} />
          <p className="text-sm font-medium mb-2" style={muted}>{t('enroll.avatarLabel')}</p>
          <div className="mb-3">
            <AvatarPicker value={newAvatar} onChange={setNewAvatar} />
          </div>
          <div className="grid grid-cols-2 gap-2 mb-3">
            {THEME_CHOICES.map(choice => {
              const active = newTheme === choice.key
              return (
                <button key={choice.key} type="button" onClick={() => setNewTheme(choice.key)}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-bold border-2 transition-all"
                  style={active
                    ? { borderColor: 'var(--color-accent)', background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }
                    : { borderColor: 'var(--color-accent-soft)', color: 'var(--color-text-muted)' }}>
                  <WorldEmblem theme={choice.tokenTheme} size={26} /> {t(choice.labelKey)}
                </button>
              )
            })}
          </div>
          <label className="text-sm font-medium block mb-1" style={muted}>{t('enroll.pin')}</label>
          <input type="password" inputMode="numeric" maxLength={4} value={newPin}
            onChange={e => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder={t('enroll.pinPlaceholder')}
            className="w-full px-3 py-2 rounded-xl text-sm mb-1 tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
            style={inputStyle} />
          <p className="text-xs mb-3" style={muted}>{t('enroll.pinHint')}</p>
          {addError && (
            <div className="flex items-center gap-1.5 text-sm mb-3" style={{ color: 'var(--color-danger)' }}>
              <AlertCircle className="w-4 h-4" /> {addError}
            </div>
          )}
          <div className="flex gap-2">
            <button onClick={handleCreate} className="px-4 py-2 text-sm rounded-xl font-bold"
              style={{ background: 'var(--color-accent)', color: 'var(--color-bg-page)' }}>
              {t('childAccounts.create')}
            </button>
            <button onClick={() => { setAdding(false); setAddError('') }}
              className="px-4 py-2 text-sm rounded-xl font-semibold flex items-center gap-1"
              style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }}>
              <X className="w-4 h-4" /> {t('childAccounts.cancel')}
            </button>
          </div>
        </div>
      )}

      {success && (
        <div className="text-sm rounded-lg px-3 py-2 border mb-4 flex items-center gap-2"
          style={{ background: 'rgba(74,222,128,0.15)', color: 'var(--color-success)', borderColor: 'rgba(74,222,128,0.4)' }}>
          <Check className="w-4 h-4" /> {success}
        </div>
      )}

      <div className="space-y-3">
        {children.map(child => (
          <div key={child.id} className="parent-card p-4">
            <div className="flex items-center gap-3 mb-3">
              <ChildAvatar avatar={child.avatar} size={48} />
              <div className="flex-1">
                <p className="font-semibold" style={primary}>{child.name}</p>
                <p className="text-xs" style={muted}>
                  {child.username
                    ? <>{t('childAccounts.username')}: <span className="font-mono" style={accent}>{child.username}</span></>
                    : <span style={{ color: 'var(--color-warning)' }}>{t('childAccounts.noAccount')}</span>
                  }
                </p>
              </div>
              <button
                onClick={() => startEdit(child)}
                className="p-2 rounded-xl transition-colors"
                style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}
                aria-label={t('childAccounts.editChild')} title={t('childAccounts.editChild')}
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => setRemovingId(child.id)}
                className="p-2 rounded-xl transition-colors"
                style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-danger)', border: '1px solid var(--color-accent-soft)' }}
                aria-label={t('childAccounts.remove')} title={t('childAccounts.remove')}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {removingId === child.id && (
              <div className="rounded-xl p-3 mb-1 flex flex-col gap-3 animate-slide-up"
                style={{ background: 'rgba(248,113,113,0.10)', border: '1px solid rgba(248,113,113,0.3)' }}>
                <p className="text-sm" style={body}>{t('childAccounts.removeConfirm', { name: child.name })}</p>
                <div className="flex gap-2">
                  <button onClick={() => handleRemove(child.id)}
                    className="px-4 py-2 text-sm rounded-xl font-bold text-white"
                    style={{ background: 'var(--color-danger)' }}>
                    {t('childAccounts.remove')}
                  </button>
                  <button onClick={() => setRemovingId(null)}
                    className="px-4 py-2 text-sm rounded-xl font-semibold"
                    style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }}>
                    {t('childAccounts.cancel')}
                  </button>
                </div>
              </div>
            )}

            {editingId === child.id && (
              <div className="rounded-xl p-3 space-y-3 animate-slide-up"
                style={{ background: 'var(--color-bg-card-elev)' }}>
                <div>
                  <label className="text-sm font-medium block mb-1" style={muted}>{t('enroll.childName')}</label>
                  <input type="text" value={editName} onChange={e => setEditName(e.target.value)}
                    placeholder={t('childAccounts.namePlaceholder')}
                    className="w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                    style={inputStyle} />
                </div>
                <div>
                  <p className="text-sm font-medium mb-2" style={muted}>{t('enroll.avatarLabel')}</p>
                  <AvatarPicker value={editAvatar} onChange={setEditAvatar} />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1" style={muted}>{t('enroll.pin')}</label>
                  <input type="password" inputMode="numeric" maxLength={4} value={pin}
                    onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder={t('enroll.pinPlaceholder')}
                    className="w-full px-3 py-2 rounded-xl text-sm tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                    style={inputStyle} />
                  <p className="text-xs mt-1" style={muted}>{t('childAccounts.pinOptional')}</p>
                </div>
                {error && (
                  <div className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--color-danger)' }}>
                    <AlertCircle className="w-4 h-4" /> {error}
                  </div>
                )}
                <div className="flex gap-2">
                  <button onClick={() => handleSave(child.id)}
                    className="px-4 py-2 text-sm rounded-xl font-bold"
                    style={{ background: 'var(--color-accent)', color: 'var(--color-bg-page)' }}>
                    {t('childAccounts.save')}
                  </button>
                  <button onClick={() => setEditingId(null)}
                    className="px-4 py-2 text-sm rounded-xl font-semibold"
                    style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }}>
                    {t('duty.cancel')}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// Illustrated avatar picker, shared by the add form and the edit panel.
function AvatarPicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {AVATAR_OPTIONS.map(opt => {
        const active = value === opt.slug
        return (
          <button key={opt.slug} type="button" onClick={() => onChange(opt.slug)}
            aria-pressed={active} aria-label={opt.slug}
            className="rounded-full p-0.5 transition-all"
            style={{ boxShadow: active ? '0 0 0 3px var(--color-accent)' : '0 0 0 1px var(--color-accent-soft)' }}>
            <ChildAvatar avatar={opt.slug} size={44} />
          </button>
        )
      })}
    </div>
  )
}
