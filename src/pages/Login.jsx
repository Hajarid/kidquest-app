import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import ChooseRole from '../components/common/ChooseRole'
import kidquestMark from '../assets/brand/kidquest-mark.png'

const CREAM = '#FDF6E3'
const INK = '#3A2E12'
const MUTED = '#8A7A50'
const PURPLE = '#6E20E2'
const GREEN = '#58C96F'

export default function Login() {
  const { login, childLogin } = useAuth()
  const { t } = useLang()
  const navigate = useNavigate()
  const location = useLocation()
  // Landing's "I already have an account" lands here and sees Choose Role
  // first; picking a role reveals that role's form. A deep link that already
  // knows the role (location.state.mode) skips straight to the form.
  const initialMode = location.state?.mode === 'child' ? 'child' : location.state?.mode === 'login' ? 'login' : null
  const [stage, setStage] = useState(initialMode ? 'form' : 'role') // role | form
  const [mode, setMode] = useState(initialMode || 'login') // login | child
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [childPassword, setChildPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForgot, setShowForgot] = useState(false)

  const isKid = mode === 'child'
  const inputStyle = { background: '#FFFFFF', border: '1px solid rgba(0,0,0,0.12)', color: INK }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'child') {
        await childLogin(username, childPassword)
      } else {
        await login(email, password)
      }
      // Imperative redirect — the /login route's conditional <Navigate> trips
      // up <AnimatePresence mode="wait"> (in-place element swap, no pathname
      // change, exit animation never resolves). Changing the pathname here
      // gives AnimatePresence a clean key transition so the next page mounts.
      // A parent goes straight to the dashboard (spec: manage everything from
      // there); a kid goes to '/', which RootRedirect forwards to their world.
      navigate(mode === 'child' ? '/' : '/parent', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (stage === 'role') {
    return <ChooseRole onPick={(role) => { setMode(role === 'child' ? 'child' : 'login'); setStage('form') }} />
  }

  return (
    <div className="min-h-screen flex justify-center" style={{ background: '#F3E8C6' }}>
      {/* Phone-proportioned column at every viewport — this is a mobile app
          first, so a wide desktop window shouldn't float a tiny card in a sea
          of blank cream; it should still read as one properly-sized screen. */}
      <div className="relative w-full flex flex-col" style={{ maxWidth: 440, background: CREAM, minHeight: '100dvh' }}>
        <div className="flex items-center justify-between p-4">
          <button
            onClick={() => { setStage('role'); setError(''); setShowForgot(false) }}
            aria-label={t('login.back')}
            className="px-3.5 py-2 rounded-full text-sm font-semibold transition-colors"
            style={{ color: INK, background: 'rgba(0,0,0,0.04)' }}
          >
            ← {t('login.back')}
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="flex-1 flex flex-col justify-center px-6 pb-10"
        >
        {/* Brand */}
        <div className="flex flex-col items-center text-center mb-6">
          <img src={kidquestMark} alt="" className="w-16 h-16 mb-2" />
          <h1 className="font-display font-bold text-xl text-gradient-kidquest">{t('app.name')}</h1>
        </div>

        {/* Auth sheet */}
        <div
          className="rounded-3xl p-6"
          style={{ background: '#FFFFFF', boxShadow: '0 20px 45px -20px rgba(0,0,0,0.18)', border: '1px solid rgba(0,0,0,0.06)' }}
        >
          <div className="flex items-center gap-2 mb-6">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: isKid ? GREEN : PURPLE }} />
            <h2 className="font-display font-bold text-lg" style={{ color: INK }}>
              {isKid ? t('login.kidLogin') : t('login.logIn')}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Kid login */}
            {mode === 'child' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: INK }}>{t('login.childNameField')}</label>
                  <input type="text" value={username} onChange={e => setUsername(e.target.value)} required
                    autoComplete="username" className="w-full rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-400 transition" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: INK }}>{t('login.pin')}</label>
                  <input type="password" inputMode="numeric" maxLength={4} value={childPassword}
                    onChange={e => setChildPassword(e.target.value.replace(/\D/g, '').slice(0, 4))} required
                    autoComplete="current-password" className="w-full rounded-xl px-3.5 py-2.5 tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-emerald-400 transition" style={inputStyle} />
                </div>
              </>
            )}

            {/* Parent login */}
            {mode !== 'child' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: INK }}>{t('login.email')}</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                    autoComplete="email" className="w-full rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-400 transition" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: INK }}>{t('login.password')}</label>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
                    autoComplete="current-password" minLength={6} className="w-full rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-400 transition" style={inputStyle} />
                </div>
              </>
            )}

            {error && (
              <div
                className="text-sm rounded-xl px-3.5 py-2.5 border"
                style={{ background: 'rgba(220,38,38,0.08)', borderColor: 'rgba(220,38,38,0.25)', color: '#DC2626' }}
              >
                {error}
              </div>
            )}

            <motion.button
              type="submit" disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="w-full font-bold py-3 rounded-xl text-white disabled:opacity-60 transition-colors"
              style={{ background: isKid ? GREEN : PURPLE, boxShadow: `0 8px 20px -8px ${isKid ? 'rgba(88,201,111,0.5)' : 'rgba(110,32,226,0.5)'}` }}>
              {loading ? '…' : isKid ? t('login.kidLogin') : t('login.logIn')}
            </motion.button>

            <p className="text-center text-sm" style={{ color: MUTED }}>
              {t('login.noAccountYet')}{' '}
              <button type="button" onClick={() => navigate('/enroll')} className="font-semibold underline" style={{ color: PURPLE }}>
                {t('landing.getStarted')}
              </button>
            </p>

            <div className="text-center">
              <button type="button" onClick={() => setShowForgot(!showForgot)}
                className="text-sm transition-colors"
                style={{ color: PURPLE }}>
                {t('login.forgotPassword')}
              </button>
              {showForgot && (
                <p
                  className="text-xs mt-2 rounded-xl p-3"
                  style={{ color: MUTED, background: 'rgba(0,0,0,0.04)' }}
                >
                  {mode === 'child' ? t('login.forgotKidHint') : t('login.forgotParentHint')}
                </p>
              )}
            </div>
          </form>
        </div>
        </motion.div>
      </div>
    </div>
  )
}
