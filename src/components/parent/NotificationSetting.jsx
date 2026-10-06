import React, { useEffect, useState } from 'react'
import { Bell, BellOff, AlertCircle } from 'lucide-react'
import { pushApi } from '../../api/push'
import { useLang } from '../../context/LangContext'

const muted   = { color: 'var(--color-text-muted)' }
const primary = { color: 'var(--color-text-primary)' }

// VAPID key arrives base64url-encoded; the Push API wants a Uint8Array.
function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - base64.length % 4) % 4)
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(b64)
  const arr = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i)
  return arr
}

export default function NotificationSetting() {
  const { t } = useLang()
  const supported = typeof window !== 'undefined'
    && 'serviceWorker' in navigator
    && 'PushManager' in window
    && 'Notification' in window

  const [permission, setPermission] = useState(supported ? Notification.permission : 'denied')
  const [active, setActive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [serverEnabled, setServerEnabled] = useState(true)

  useEffect(() => {
    if (!supported) return
    let cancelled = false
    ;(async () => {
      try {
        const info = await pushApi.getKey()
        if (cancelled) return
        setServerEnabled(!!info?.enabled)
      } catch { /* keep optimistic */ }
      try {
        const reg = await navigator.serviceWorker.ready
        const sub = await reg.pushManager.getSubscription()
        if (!cancelled) setActive(!!sub)
      } catch { /* ignore */ }
    })()
    return () => { cancelled = true }
  }, [supported])

  async function enable() {
    setError(''); setBusy(true)
    try {
      const perm = await Notification.requestPermission()
      setPermission(perm)
      if (perm !== 'granted') { setError(t('push.denied')); return }
      const info = await pushApi.getKey()
      if (!info?.enabled || !info.publicKey) { setError(t('push.serverOff')); return }
      const reg = await navigator.serviceWorker.ready
      let sub = await reg.pushManager.getSubscription()
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(info.publicKey),
        })
      }
      await pushApi.subscribe(sub.toJSON())
      setActive(true)
    } catch (err) {
      console.error(err)
      setError(err?.message || 'Failed to enable notifications')
    } finally { setBusy(false) }
  }

  async function disable() {
    setError(''); setBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        try { await pushApi.unsubscribe(sub.endpoint) } catch { /* best-effort */ }
        await sub.unsubscribe()
      }
      setActive(false)
    } catch (err) {
      setError(err?.message || 'Failed to disable notifications')
    } finally { setBusy(false) }
  }

  if (!supported) return null

  return (
    <div className="parent-card p-4 flex items-start gap-3">
      <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
        {active ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm" style={primary}>{t('push.title')}</p>
        <p className="text-xs mt-0.5" style={muted}>
          {active ? t('push.activeBody') : t('push.idleBody')}
        </p>
        {error && (
          <p className="text-xs mt-2 inline-flex items-center gap-1" style={{ color: 'var(--color-danger)' }}>
            <AlertCircle className="w-3 h-3" /> {error}
          </p>
        )}
        {permission === 'denied' && !active && (
          <p className="text-xs mt-2" style={muted}>{t('push.browserBlocked')}</p>
        )}
        {!serverEnabled && (
          <p className="text-xs mt-2" style={muted}>{t('push.serverOff')}</p>
        )}
      </div>
      <button
        type="button"
        onClick={active ? disable : enable}
        disabled={busy || permission === 'denied' || !serverEnabled}
        className="parent-btn text-sm px-3 py-1.5 rounded-lg font-semibold disabled:opacity-50"
      >
        {busy ? '…' : active ? t('push.disable') : t('push.enable')}
      </button>
    </div>
  )
}
