import React, { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { TrendingUp, TrendingDown, Sparkles, AlertTriangle, RotateCcw } from 'lucide-react'
import ChildAvatar from '../common/ChildAvatar'

const muted   = { color: 'var(--color-text-muted)' }
const body    = { color: 'var(--color-text-body)' }
const primary = { color: 'var(--color-text-primary)' }

const inputStyle = {
  background: 'var(--color-bg-card-elev)',
  color: 'var(--color-text-body)',
  border: '1px solid var(--color-accent-soft)',
}

export default function CoinAdjuster() {
  const { children, adjustCoins, setCoins } = useApp()
  const { t } = useLang()
  const [selectedChild, setSelectedChild] = useState(children[0]?.id || '')
  const [amount, setAmount] = useState(5)
  const [reason, setReason] = useState('')
  const [mode, setMode] = useState('add') // add | deduct | set

  const handleSubmit = () => {
    if (!selectedChild) return
    if (mode === 'set') {
      if (amount < 0) return
      setCoins(selectedChild, amount, reason || t('coins.setReason'))
    } else {
      if (amount <= 0) return
      const adjustedAmount = mode === 'add' ? amount : -amount
      adjustCoins(selectedChild, adjustedAmount, reason || (mode === 'add' ? t('coins.goodDeed') : t('coins.penalty')))
    }
    setReason('')
    setAmount(mode === 'set' ? 0 : 5)
  }

  const child = children.find(c => c.id === selectedChild)

  return (
    <div className="parent-card p-5">
      <h3 className="font-semibold text-lg mb-4" style={primary}>{t('coins.title')}</h3>

      {/* Child selector */}
      <div className="flex gap-2 mb-4">
        {children.map(c => {
          const active = selectedChild === c.id
          return (
            <button key={c.id} onClick={() => setSelectedChild(c.id)}
              className="flex-1 p-3 rounded-xl text-center transition-all"
              style={{
                background: active ? 'var(--color-accent-soft)' : 'var(--color-bg-card-elev)',
                boxShadow: active ? '0 0 0 2px var(--color-accent)' : 'none',
                color: 'var(--color-text-body)',
              }}>
              <span className="flex justify-center mb-1"><ChildAvatar avatar={c.avatar} size={32} /></span>
              <span className="text-sm font-medium">{c.name}</span>
              <span className="text-xs block" style={muted}>{c.coins} {t('home.coins')}</span>
            </button>
          )
        })}
      </div>

      {/* Mode toggle */}
      <div className="flex rounded-xl p-1 mb-4" style={{ background: 'var(--color-bg-card-elev)' }}>
        {[
          { id: 'add',    icon: Sparkles,      label: t('coins.goodDeed'), bg: 'var(--color-success)' },
          { id: 'deduct', icon: AlertTriangle, label: t('coins.penalty'),  bg: 'var(--color-danger)' },
          { id: 'set',    icon: RotateCcw,     label: t('coins.set'),      bg: 'var(--color-warning)' },
        ].map(m => {
          const Icon = m.icon, active = mode === m.id
          return (
            <button key={m.id}
              onClick={() => { setMode(m.id); setAmount(m.id === 'set' ? 0 : 5) }}
              className="flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1 transition-all"
              style={{
                background: active ? m.bg : 'transparent',
                color: active ? '#fff' : 'var(--color-text-muted)',
                boxShadow: active ? 'var(--shadow-1)' : 'none',
              }}>
              <Icon className="w-4 h-4" /> {m.label}
            </button>
          )
        })}
      </div>

      {mode === 'set' ? (
        <div className="mb-3">
          <label className="text-sm font-medium block mb-1" style={muted}>{t('coins.setTo')}</label>
          <input type="number" min="0" value={amount}
            onChange={e => setAmount(Math.max(0, parseInt(e.target.value) || 0))}
            className="w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
            style={inputStyle} />
        </div>
      ) : (
        <div className="flex gap-2 mb-3">
          {[2, 5, 10, 15, 20].map(n => {
            const active = amount === n
            const accentBg = mode === 'add' ? 'rgba(74,222,128,0.20)' : 'rgba(248,113,113,0.20)'
            const accentColor = mode === 'add' ? 'var(--color-success)' : 'var(--color-danger)'
            return (
              <button key={n} onClick={() => setAmount(n)}
                className="flex-1 py-2 rounded-xl text-sm font-semibold transition-all"
                style={{
                  background: active ? accentBg : 'var(--color-bg-card-elev)',
                  color: active ? accentColor : 'var(--color-text-muted)',
                  boxShadow: active ? `0 0 0 2px ${accentColor}` : 'none',
                }}>
                {mode === 'add' ? '+' : '-'}{n}
              </button>
            )
          })}
        </div>
      )}

      <input type="text" value={reason} onChange={e => setReason(e.target.value)}
        placeholder={mode === 'set' ? t('coins.setPlaceholder') : mode === 'add' ? t('coins.goodPlaceholder') : t('coins.penaltyPlaceholder')}
        className="w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)] mb-3"
        style={inputStyle} />

      <button onClick={handleSubmit}
        className="w-full py-3 rounded-xl font-bold text-white transition-all active:scale-95 flex items-center justify-center gap-2"
        style={{
          background: mode === 'add' ? 'var(--color-success)'
            : mode === 'deduct' ? 'var(--color-danger)'
            : 'var(--color-warning)',
        }}>
        {mode === 'add' ? (
          <><TrendingUp className="w-5 h-5" /> {t('coins.award', { amount, name: child?.name })}</>
        ) : mode === 'deduct' ? (
          <><TrendingDown className="w-5 h-5" /> {t('coins.deduct', { amount, name: child?.name })}</>
        ) : (
          <><RotateCcw className="w-5 h-5" /> {t('coins.setBtn', { amount, name: child?.name })}</>
        )}
      </button>
    </div>
  )
}
