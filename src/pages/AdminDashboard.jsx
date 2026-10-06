import React, { useState, useEffect } from 'react'
import { useLang } from '../context/LangContext'
import { adminApi } from '../api/admin'
import { Check } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const TOKEN_KEY = 'kq-admin-token'
const inputStyle = { background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }
const accentButton = { background: 'var(--color-accent)', color: 'var(--color-bg-page)' }

// Simple admin page: log in with the admin username and password, then approve
// families who are waiting to be let in. Closing the tab ends the session.
export default function AdminDashboard() {
  const { t } = useLang()
  const navigate = useNavigate()
  const [loggedIn, setLoggedIn] = useState(() => !!sessionStorage.getItem(TOKEN_KEY))
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [users, setUsers] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const signOut = () => {
    sessionStorage.removeItem(TOKEN_KEY)
    setUsers(null)
    setLoggedIn(false)
  }

  useEffect(() => {
    if (!loggedIn) return
    adminApi.listUsers()
      .then(({ users }) => setUsers(users))
      .catch(err => { if (err.status === 401) signOut(); else setUsers([]) })
  }, [loggedIn])

  const login = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const { token } = await adminApi.login(username, password)
      sessionStorage.setItem(TOKEN_KEY, token)
      setPassword('')
      setLoggedIn(true)
    } catch {
      setError(t('admin.loginFailed'))
    }
  }

  const approve = async (id) => {
    setBusyId(id)
    try {
      await adminApi.approveUser(id)
      setUsers(prev => prev.filter(u => u.id !== id))
    } catch (err) {
      if (err.status === 401) signOut()
    } finally {
      setBusyId(null)
    }
  }

  const pending = (users || []).filter(u => !u.approved)

  return (
    <div data-theme="command" className="min-h-screen p-4 md:p-8"
      style={{ background: 'var(--color-bg-page)', color: 'var(--color-text-body)' }}>
      <div className="max-w-2xl mx-auto">
        {!loggedIn ? (
          <form onSubmit={login} className="parent-card p-6 space-y-3 max-w-sm mx-auto mt-12">
            <h1 className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{t('admin.title')}</h1>
            <input type="text" value={username} onChange={e => setUsername(e.target.value)} autoComplete="username"
              placeholder={t('admin.username')} aria-label={t('admin.username')}
              className="w-full px-3 py-2 rounded-xl text-sm" style={inputStyle} />
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password"
              placeholder={t('admin.password')} aria-label={t('admin.password')}
              className="w-full px-3 py-2 rounded-xl text-sm" style={inputStyle} />
            {error && <p role="alert" className="text-sm" style={{ color: 'var(--color-danger)' }}>{error}</p>}
            <button type="submit" className="w-full py-2 rounded-xl text-sm font-bold" style={accentButton}>
              {t('admin.login')}
            </button>
          </form>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{t('admin.title')}</h1>
              <button type="button" onClick={signOut} className="text-sm font-semibold" style={{ color: 'var(--color-text-muted)' }}>
                {t('admin.logout')}
              </button>
            </div>

            <h2 className="text-sm font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--color-text-muted)' }}>
              {t('admin.pending')}
            </h2>

            {users === null ? (
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{t('admin.loading')}</p>
            ) : pending.length === 0 ? (
              <p className="text-sm parent-card p-4" style={{ color: 'var(--color-text-muted)' }}>{t('admin.noPending')}</p>
            ) : (
              <ul className="space-y-3">
                {pending.map(u => (
                  <li key={u.id} className="parent-card p-4 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate" style={{ color: 'var(--color-text-primary)' }}>
                        {u.family_name || t('admin.noFamilyName')}
                      </p>
                      <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }}>{u.email}</p>
                    </div>
                    <button type="button" onClick={() => approve(u.id)} disabled={busyId === u.id}
                      className="px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1 disabled:opacity-60"
                      style={accentButton}>
                      <Check className="w-4 h-4" /> {t('admin.approveBtn')}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <button type="button" onClick={() => navigate('/')}
              className="mt-8 text-sm font-semibold" style={{ color: 'var(--color-accent)' }}>
              ← {t('app.backHome')}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
