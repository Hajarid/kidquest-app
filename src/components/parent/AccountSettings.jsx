import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LangContext'
import { authApi } from '../../api/auth'
import { Download, Trash2, AlertCircle, ShieldCheck } from 'lucide-react'

const muted = { color: 'var(--color-text-muted)' }
const primary = { color: 'var(--color-text-primary)' }
const body = { color: 'var(--color-text-body)' }

// Parent account & data controls (COPPA/GDPR): data export + account deletion.
export default function AccountSettings() {
  const { t } = useLang()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleExport = async () => {
    setError('')
    try {
      const data = await authApi.exportData()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'kidquest-export.json'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) { setError(err.message) }
  }

  const handleDelete = async () => {
    setBusy(true); setError('')
    try {
      await authApi.deleteAccount()
      logout()
      navigate('/login', { replace: true })
    } catch (err) { setError(err.message); setBusy(false) }
  }

  return (
    <div className="max-w-xl space-y-4">
      <div className="mb-2">
        <h3 className="font-semibold text-lg" style={primary}>{t('settings.title')}</h3>
      </div>

      {error && (
        <div className="flex items-center gap-1.5 text-sm rounded-lg px-3 py-2"
          style={{ background: 'rgba(248,113,113,0.12)', color: 'var(--color-danger)' }}>
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {/* Export */}
      <div className="parent-card p-4">
        <h4 className="font-bold mb-1" style={primary}>{t('settings.exportTitle')}</h4>
        <p className="text-sm mb-3" style={muted}>{t('settings.exportBody')}</p>
        <button onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm"
          style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}>
          <Download className="w-4 h-4" /> {t('settings.exportBtn')}
        </button>
      </div>

      {/* Delete */}
      <div className="parent-card p-4" style={{ border: '1px solid color-mix(in srgb, var(--color-danger) 40%, transparent)' }}>
        <h4 className="font-bold mb-1" style={{ color: 'var(--color-danger)' }}>{t('settings.deleteTitle')}</h4>
        <p className="text-sm mb-3" style={muted}>{t('settings.deleteBody')}</p>
        {!confirming ? (
          <button onClick={() => setConfirming(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-white"
            style={{ background: 'var(--color-danger)' }}>
            <Trash2 className="w-4 h-4" /> {t('settings.deleteBtn')}
          </button>
        ) : (
          <div className="rounded-xl p-3" style={{ background: 'rgba(248,113,113,0.1)' }}>
            <p className="text-sm mb-3" style={body}>{t('settings.deleteConfirm')}</p>
            <div className="flex gap-2">
              <button onClick={handleDelete} disabled={busy}
                className="px-4 py-2 rounded-xl font-bold text-sm text-white disabled:opacity-60"
                style={{ background: 'var(--color-danger)' }}>
                {t('settings.deleteConfirmBtn')}
              </button>
              <button onClick={() => setConfirming(false)}
                className="px-4 py-2 rounded-xl font-semibold text-sm"
                style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)' }}>
                {t('settings.cancel')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Legal links */}
      <div className="flex items-center gap-4 text-sm px-1" style={muted}>
        <ShieldCheck className="w-4 h-4" />
        <a href="/privacy" target="_blank" rel="noreferrer" className="underline hover:opacity-80">{t('settings.privacyLink')}</a>
        <a href="/terms" target="_blank" rel="noreferrer" className="underline hover:opacity-80">{t('settings.termsLink')}</a>
      </div>
    </div>
  )
}
