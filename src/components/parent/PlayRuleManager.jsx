import React, { useEffect, useRef, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { Plus, Trash2, Edit3, Save, X, Shield, Sparkles, AlertTriangle } from 'lucide-react'
import ChildAvatar from '../common/ChildAvatar'
import { Coin, HeartCoin } from '../common/Currency'

const muted   = { color: 'var(--color-text-muted)' }
const body    = { color: 'var(--color-text-body)' }
const primary = { color: 'var(--color-text-primary)' }
const accent  = { color: 'var(--color-accent)' }
const accentButton = { background: 'var(--color-accent)', color: 'var(--color-bg-page)' }
const ghostButton  = { background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }
const inputStyle   = { background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }

const DEFAULT_FORM = { title: '', effect: 5, currency: 'coin', makeItRight: false, reason: '', recoverAmount: 0 }

// Small currency toggle used both in the create/edit form and reused nowhere
// else — just two illustrated buttons, active one gets the accent ring.
function CurrencyToggle({ value, onChange }) {
  return (
    <div className="inline-flex rounded-xl overflow-hidden" style={{ border: '1px solid var(--color-accent-soft)' }} role="radiogroup" aria-label="Währung">
      {[['coin', Coin, 'Münzen'], ['heart', HeartCoin, 'Herzen']].map(([id, Icon, label]) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)}
          className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold"
          style={{
            background: value === id ? 'var(--color-accent-soft)' : 'transparent',
            color: value === id ? 'var(--color-accent)' : 'var(--color-text-muted)',
          }}>
          <Icon size={18} />{label}
        </button>
      ))}
    </div>
  )
}

// The family's Rule Book (spec §17-21): reusable rules a parent applies when a
// real situation happens, distinct from scheduled Quest Cards. Each row can be
// applied to a specific child right now — positive rules just award points;
// negative rules with Make It Right open a repair the child responds to.
export default function PlayRuleManager() {
  const { playrules, addPlayrule, updatePlayrule, removePlayrule, applyPlayrule, children } = useApp()
  const { t } = useLang()
  const [showAdd, setShowAdd] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(DEFAULT_FORM)
  const [applyingId, setApplyingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const confirmationRef = useRef(null)
  useEffect(() => {
    if (confirmation) {
      confirmationRef.current?.scrollIntoView({ block: 'center' })
      confirmationRef.current?.focus()
    }
  }, [confirmation])

  const save = async (id) => {
    if (busy) return
    setBusy(true); setError(''); setNotice('')
    try {
      const makeItRight = form.currency === 'coin' && form.makeItRight
      const data = { ...form, title: form.title.trim(), makeItRight, recoverAmount: makeItRight ? form.recoverAmount : 0 }
      if (id) await updatePlayrule(id, data)
      else await addPlayrule(data)
      setForm(DEFAULT_FORM); setShowAdd(false); setEditingId(null)
      setNotice('Regel gespeichert.')
    } catch (err) { setError(err.message || 'Speichern fehlgeschlagen.') }
    finally { setBusy(false) }
  }
  const handleAdd = () => save(null)
  const handleUpdate = (id) => save(id)
  const startEdit = (rule) => {
    setForm({ title: rule.title, effect: rule.effect, currency: rule.currency || 'coin', makeItRight: rule.make_it_right, reason: rule.reason || '', recoverAmount: rule.recover_amount || 0 })
    setEditingId(rule.id); setShowAdd(false); setError(''); setNotice('')
  }
  const apply = async (ruleId, childId) => {
    if (busy) return
    setBusy(true); setError(''); setNotice('')
    try {
      await applyPlayrule(ruleId, childId)
      setConfirmation(null); setApplyingId(null)
      setNotice('Regel angewendet.')
    } catch (err) { setError(err.message || 'Anwenden fehlgeschlagen.') }
    finally { setBusy(false) }
  }
  const remove = async (id) => {
    if (busy) return
    setBusy(true); setError(''); setNotice('')
    try {
      await removePlayrule(id); setConfirmation(null)
      if (editingId === id) setEditingId(null)
      setNotice('Regel entfernt.')
    } catch (err) { setError(err.message || 'Löschen fehlgeschlagen.') }
    finally { setBusy(false) }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg flex items-center gap-2" style={primary}>
          <Shield className="w-5 h-5" style={accent} /> {t('playrule.title')}
        </h3>
        <button
          disabled={busy} onClick={() => { setShowAdd(!showAdd); setEditingId(null); setForm(DEFAULT_FORM); setError('') }}
          className="parent-btn flex items-center gap-2 px-4 py-2 text-sm font-bold"
          style={accentButton}
        >
          <Plus className="w-4 h-4" /> {t('playrule.add')}
        </button>
      </div>
      {error && <p role="alert" className="text-sm mb-4" style={{ color: 'var(--color-danger)' }}>{error}</p>}
      {notice && <p role="status" className="text-sm mb-4" style={primary}>{notice}</p>}
      {confirmation && <section ref={confirmationRef} tabIndex={-1} className="parent-card p-4 mb-4" aria-label="Regel bestätigen">
        <h4 className="font-bold mb-2" style={primary}>{confirmation.remove ? 'Regel entfernen?' : `${confirmation.child.name}: ${confirmation.rule.title}`}</h4>
        <p className="text-sm mb-3 inline-flex items-center gap-1.5" style={body}>{confirmation.remove
          ? confirmation.rule.title
          : (() => {
              const isHeart = confirmation.rule.currency === 'heart'
              const balance = isHeart ? confirmation.child.hearts : confirmation.child.coins
              return <>
                {confirmation.rule.effect > 0 ? '+' : ''}{confirmation.rule.effect} {isHeart ? <HeartCoin size={18} /> : <Coin size={18} />}
                {' · '}{balance} → {Math.max(0, balance + confirmation.rule.effect)}
              </>
            })()}</p>
        <div className="flex gap-2">
          <button disabled={busy} className="parent-btn px-4 py-3 font-bold disabled:opacity-50" style={accentButton} onClick={() => confirmation.remove ? remove(confirmation.rule.id) : apply(confirmation.rule.id, confirmation.child.id)}>{busy ? 'Wird gespeichert …' : confirmation.remove ? 'Entfernen' : 'Regel jetzt anwenden'}</button>
          <button disabled={busy} className="parent-btn px-4 py-3" style={ghostButton} onClick={() => setConfirmation(null)}>Abbrechen</button>
        </div>
      </section>}

      {(showAdd || editingId) && (
        <div className="parent-card p-4 mb-4 animate-slide-up" style={{ borderColor: 'var(--color-accent)' }}>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium block mb-1" style={muted}>{t('playrule.name')}</label>
              <input aria-label="Regelname" maxLength={200} type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder={t('playrule.namePlaceholder')}
                className="w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                style={inputStyle} />
            </div>

            <div>
              <label className="text-sm font-medium block mb-1" style={muted}>Auswirkung</label>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <CurrencyToggle value={form.currency}
                  onChange={c => setForm({ ...form, currency: c, makeItRight: c === 'coin' && form.makeItRight, recoverAmount: c === 'coin' ? form.recoverAmount : 0 })} />
                <select aria-label="Regelart" value={form.effect < 0 ? 'deduct' : 'add'} className="px-3 py-2 rounded-xl text-sm" style={inputStyle}
                  onChange={e => setForm({ ...form, effect: (e.target.value === 'deduct' ? -1 : 1) * (Math.abs(form.effect) || 5), makeItRight: e.target.value === 'deduct' && form.makeItRight, recoverAmount: 0 })}>
                  <option value="add">Positive Anerkennung (+)</option><option value="deduct">Vereinbarter Abzug (−)</option>
                </select>
              </div>
              <input aria-label="Anzahl" type="number" min="1" max="1000" value={Math.abs(form.effect)}
                onChange={e => setForm({ ...form, effect: (form.effect < 0 ? -1 : 1) * Math.max(1, Number(e.target.value) || 1) })}
                className="w-28 px-3 py-2 rounded-xl text-sm text-center focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                style={inputStyle} />
            </div>

            {form.effect < 0 && form.currency === 'coin' && <label className="flex items-center gap-2 text-sm cursor-pointer select-none" style={body}>
              <input type="checkbox" checked={form.makeItRight}
                onChange={e => setForm({ ...form, makeItRight: e.target.checked })}
                className="w-4 h-4 accent-[color:var(--color-accent)]" />
              {t('playrule.makeItRight')}
            </label>}

            {form.makeItRight && (
              <>
                <div>
                  <label className="text-sm font-medium block mb-1" style={muted}>Grund</label>
                  <input aria-label="Erklärung für das Kind" maxLength={300} type="text" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                    style={inputStyle} />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1" style={muted}>Rückgabe in Münzen</label>
                  <input aria-label="Münzen zurückgewinnen" type="number" min="0" max={Math.abs(form.effect)} value={form.recoverAmount}
                    onChange={e => setForm({ ...form, recoverAmount: parseInt(e.target.value) || 0 })}
                    className="w-28 px-3 py-2 rounded-xl text-sm text-center focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                    style={inputStyle} />
                </div>
              </>
            )}

            <div className="flex gap-2 pt-2">
              {editingId ? (
                <button disabled={busy} onClick={() => handleUpdate(editingId)}
                  className="parent-btn px-4 py-2 text-sm font-bold flex items-center gap-1" style={accentButton}>
                  <Save className="w-4 h-4" /> {t('playrule.save')}
                </button>
              ) : (
                <button disabled={busy} onClick={handleAdd}
                  className="parent-btn px-4 py-2 text-sm font-bold flex items-center gap-1" style={accentButton}>
                  <Plus className="w-4 h-4" /> {t('playrule.add')}
                </button>
              )}
              <button onClick={() => { setShowAdd(false); setEditingId(null) }}
                className="parent-btn px-4 py-2 text-sm flex items-center gap-1" style={ghostButton}>
                <X className="w-4 h-4" /> {t('playrule.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {playrules.length === 0 && <p className="text-sm p-4" style={muted}>Noch keine Regeln</p>}
        {playrules.map(rule => (
          <div key={rule.id} className="parent-card p-3">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: rule.effect > 0 ? 'var(--color-accent-soft)' : 'rgba(248,113,113,0.15)' }}>
                {rule.effect > 0
                  ? <Sparkles className="w-5 h-5" style={{ color: 'var(--color-accent)' }} />
                  : <AlertTriangle className="w-5 h-5" style={{ color: 'var(--color-danger)' }} />}
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate" style={body}>{rule.title}</p>
                <p className="text-xs" style={muted}>
                  {rule.effect > 0 ? t('playrule.positive') : t('playrule.consequence')}
                  {rule.make_it_right ? ` · ${t('playrule.makeItRight')}` : ''}
                </p>
              </div>
              <span className="text-sm font-semibold px-2 py-1 rounded-lg inline-flex items-center gap-1"
                style={{
                  color: rule.effect > 0 ? 'var(--color-success)' : 'var(--color-danger)',
                  background: rule.effect > 0 ? 'rgba(74,222,128,0.15)' : 'rgba(248,113,113,0.15)',
                }}>
                {rule.effect > 0 ? '+' : ''}{rule.effect} {rule.currency === 'heart' ? <HeartCoin size={17} /> : <Coin size={17} />}
              </span>
              <button disabled={busy} onClick={() => startEdit(rule)}
                className="p-2 rounded-lg transition-colors hover:bg-[color:var(--color-accent-soft)]" aria-label="Regel bearbeiten">
                <Edit3 className="w-4 h-4" style={muted} />
              </button>
              <button disabled={busy} onClick={() => setConfirmation({ rule, remove: true })}
                className="p-2 rounded-lg transition-colors hover:bg-[rgba(248,113,113,0.15)]" aria-label="Regel entfernen">
                <Trash2 className="w-4 h-4" style={{ color: 'var(--color-danger)' }} />
              </button>
            </div>

            {applyingId === rule.id ? (
              <div className="flex flex-wrap gap-2 mt-3 pt-3" style={{ borderTop: '1px solid var(--color-accent-soft)' }}>
                {children.map(c => (
                  <button key={c.id} disabled={busy} onClick={() => { setConfirmation({ rule, child: c }); setError('') }}
                    className="px-3 py-2 rounded-xl text-sm font-semibold disabled:opacity-60 inline-flex items-center gap-1.5"
                    style={ghostButton}>
                    <ChildAvatar avatar={c.avatar} size={18} /> {t('playrule.applyTo', { name: c.name })}
                  </button>
                ))}
                <button onClick={() => setApplyingId(null)} className="px-3 py-2 rounded-xl text-sm" style={muted}>
                  {t('playrule.cancel')}
                </button>
              </div>
            ) : (
              <button onClick={() => setApplyingId(rule.id)}
                className="parent-btn w-full mt-3 py-2 rounded-xl text-sm font-bold" style={accentButton}>
                {t('playrule.apply')}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
