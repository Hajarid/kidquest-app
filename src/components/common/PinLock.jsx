import React, { useState, useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LangContext'
import { Lock, KeyRound, ShieldPlus, Delete } from 'lucide-react'

const card = {
  background: 'var(--color-bg-card)',
  border: '1px solid var(--color-accent-soft)',
  borderRadius: 'var(--radius-lg)',
  boxShadow: 'var(--shadow-glow)',
}
const keyBtn = {
  background: 'var(--color-bg-card-elev)',
  color: 'var(--color-text-body)',
  borderRadius: 'var(--radius-md)',
}

export default function PinLock({ onSuccess }) {
  const { verifyPin, unlockParent } = useApp()
  const { user, setupPin, recoverPin } = useAuth()
  const { t } = useLang()

  const firstRun = !user?.pinSet
  const [stage, setStage] = useState(firstRun ? 'set' : 'unlock') // set|confirm|recovery|unlock|forgot
  const [firstPin, setFirstPin] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [shake, setShake] = useState(false)
  const [busy, setBusy] = useState(false)
  const [lockedFor, setLockedFor] = useState(0)
  const [recoveryCode, setRecoveryCode] = useState('')
  const [fgCode, setFgCode] = useState('')
  const [fgPin, setFgPin] = useState('')

  // Rate-limit countdown
  useEffect(() => {
    if (lockedFor <= 0) return
    const id = setInterval(() => setLockedFor(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [lockedFor])

  const fail = (msg) => {
    setError(msg); setShake(true)
    setTimeout(() => { setPin(''); setShake(false) }, 600)
  }

  const complete = async (code) => {
    if (stage === 'unlock') {
      setBusy(true)
      const { valid, retryAfter } = await verifyPin(code)
      setBusy(false)
      if (valid) return onSuccess()
      if (retryAfter > 0) { setLockedFor(retryAfter); fail(t('pin.locked', { n: retryAfter })) }
      else fail(t('pin.wrong'))
    } else if (stage === 'set') {
      setFirstPin(code); setPin(''); setError(''); setStage('confirm')
    } else if (stage === 'confirm') {
      if (code !== firstPin) { setFirstPin(''); setStage('set'); return fail(t('pin.mismatch')) }
      setBusy(true)
      try {
        const rc = await setupPin(code)
        setBusy(false)
        if (rc) { setRecoveryCode(rc); setStage('recovery') }
        else { unlockParent(); onSuccess() }
      } catch { setBusy(false); fail(t('pin.wrong')) }
    }
  }

  const handleDigit = (d) => {
    if (pin.length >= 4 || busy || lockedFor > 0) return
    const next = pin + d
    setPin(next); setError('')
    if (next.length === 4) complete(next)
  }
  const handleBackspace = () => { setPin(p => p.slice(0, -1)); setError('') }

  const submitForgot = async () => {
    if (busy || lockedFor > 0) return
    if (!fgCode.trim() || fgPin.length !== 4) return setError(t('pin.invalidRecovery'))
    setBusy(true)
    try {
      await recoverPin(fgCode, fgPin)
      setBusy(false); unlockParent(); onSuccess()
    } catch (e) {
      setBusy(false)
      if (e.status === 429) { const n = e.data?.retryAfter || 30; setLockedFor(n); setError(t('pin.locked', { n })) }
      else setError(t('pin.invalidRecovery'))
    }
  }

  const titles = {
    unlock: [t('pin.title'), t('pin.subtitle'), Lock],
    set: [t('pin.setTitle'), t('pin.setSubtitle'), ShieldPlus],
    confirm: [t('pin.confirmTitle'), t('pin.confirmSubtitle'), ShieldPlus],
    recovery: [t('pin.recoveryTitle'), t('pin.recoverySubtitle'), KeyRound],
    forgot: [t('pin.forgotTitle'), t('pin.forgotSubtitle'), KeyRound],
  }
  const [title, subtitle, Icon] = titles[stage]
  const locked = lockedFor > 0

  return (
    <div data-theme="command" className="min-h-screen flex items-center justify-center p-4"
         style={{ background: 'var(--color-bg-page)', fontFamily: 'var(--font-body)' }}>
      <div className={`p-8 w-full max-w-sm text-center ${shake ? 'animate-[shake_0.5s_ease-in-out]' : ''}`} style={card}>

        <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
             style={{ background: 'var(--color-accent-soft)' }}>
          <Icon className="w-10 h-10" style={{ color: 'var(--color-accent)' }} />
        </div>

        <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>{title}</h2>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>{subtitle}</p>

        {/* RECOVERY DISPLAY (first-run, once) */}
        {stage === 'recovery' ? (
          <>
            <div className="font-mono text-lg tracking-widest rounded-xl px-3 py-4 mb-6 select-all"
                 style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-accent)', wordBreak: 'break-all' }}>
              {recoveryCode}
            </div>
            <button onClick={() => { unlockParent(); onSuccess() }}
              className="w-full py-3 rounded-xl font-bold"
              style={{ background: 'var(--color-accent)', color: 'var(--color-bg-page)' }}>
              {t('pin.recoverySaved')}
            </button>
          </>
        ) : stage === 'forgot' ? (
          /* FORGOT-PIN FORM */
          <div className="space-y-3 text-start">
            <label className="block text-sm" style={{ color: 'var(--color-text-muted)' }}>{t('pin.recoveryCodeLabel')}</label>
            <input value={fgCode} onChange={e => setFgCode(e.target.value)} autoComplete="off"
              className="w-full rounded-xl px-3 py-2.5 font-mono tracking-wider focus:outline-none focus:ring-2"
              style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }} />
            <label className="block text-sm pt-1" style={{ color: 'var(--color-text-muted)' }}>{t('pin.newPinLabel')}</label>
            <input value={fgPin} onChange={e => setFgPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              inputMode="numeric" type="password" autoComplete="new-password"
              className="w-full rounded-xl px-3 py-2.5 tracking-[0.5em] focus:outline-none focus:ring-2"
              style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }} />
            {error && <p className="text-sm" style={{ color: 'var(--color-danger)' }}>{error}</p>}
            <div className="flex gap-2 pt-2">
              <button onClick={() => { setStage('unlock'); setError(''); setFgCode(''); setFgPin('') }}
                className="flex-1 py-3 rounded-xl font-semibold"
                style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)' }}>
                {t('pin.cancel')}
              </button>
              <button onClick={submitForgot} disabled={busy || locked}
                className="flex-1 py-3 rounded-xl font-bold disabled:opacity-50"
                style={{ background: 'var(--color-accent)', color: 'var(--color-bg-page)' }}>
                {t('pin.reset')}
              </button>
            </div>
          </div>
        ) : (
          /* KEYPAD (unlock / set / confirm) */
          <>
            <div className="flex justify-center gap-4 mb-6" aria-hidden="true">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="w-4 h-4 rounded-full transition-all duration-200"
                  style={{
                    background: i < pin.length ? (error ? 'var(--color-danger)' : 'var(--color-accent)') : 'var(--color-accent-soft)',
                    transform: i < pin.length ? 'scale(1.25)' : 'none',
                  }} />
              ))}
            </div>

            {(error || locked) && (
              <p className="text-sm mb-4 animate-slide-up" style={{ color: 'var(--color-danger)' }}>
                {locked ? t('pin.locked', { n: lockedFor }) : error}
              </p>
            )}

            <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto" style={{ opacity: locked ? 0.5 : 1 }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => (
                <button key={d} onClick={() => handleDigit(String(d))} disabled={busy || locked} aria-label={String(d)}
                  className="h-16 text-xl font-semibold transition-transform duration-150 hover:scale-105 active:scale-95" style={keyBtn}>
                  {d}
                </button>
              ))}
              <div />
              <button onClick={() => handleDigit('0')} disabled={busy || locked} aria-label="0"
                className="h-16 text-xl font-semibold transition-transform duration-150 hover:scale-105 active:scale-95" style={keyBtn}>
                0
              </button>
              <button onClick={handleBackspace} disabled={busy || locked} aria-label="Löschen"
                className="h-16 flex items-center justify-center transition-transform duration-150 hover:scale-105 active:scale-95"
                style={{ ...keyBtn, color: 'var(--color-text-muted)' }}>
                <Delete className="w-5 h-5" />
              </button>
            </div>

            {firstRun && (stage === 'set' || stage === 'confirm') && (
              <p className="text-xs mt-6" style={{ color: 'var(--color-text-muted)' }}>{t('pin.tip')}</p>
            )}
            {stage === 'unlock' && (
              <button onClick={() => { setStage('forgot'); setError(''); setPin('') }}
                className="text-sm mt-6 underline-offset-2 hover:underline" style={{ color: 'var(--color-accent)' }}>
                {t('pin.forgot')}
              </button>
            )}
          </>
        )}
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-10px); } 40% { transform: translateX(10px); }
          60% { transform: translateX(-10px); } 80% { transform: translateX(10px); }
        }
      `}</style>
    </div>
  )
}
