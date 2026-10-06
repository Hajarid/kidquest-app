import React, { useState, useEffect } from 'react'
import { useLang } from '../../context/LangContext'
import { Timer } from 'lucide-react'

export default function ResetTimer({ theme = 'minecraft' }) {
  const { t } = useLang()
  const [timeLeft, setTimeLeft] = useState(getTimeUntilMidnight())

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(getTimeUntilMidnight())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const hours = String(timeLeft.hours).padStart(2, '0')
  const minutes = String(timeLeft.minutes).padStart(2, '0')
  const seconds = String(timeLeft.seconds).padStart(2, '0')

  const clock = `${hours}:${minutes}:${seconds}`

  // Token-driven — one look for every world (LANTERN engine).
  return (
    <div className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl"
      style={{ background: 'var(--color-bg-card)', border: '1px solid var(--surface-line)' }}>
      <Timer className="w-4 h-4" style={{ color: 'var(--color-accent-text)' }} />
      <span className="font-display text-sm" style={{ color: 'var(--color-text-muted)' }}>{t('timer.resetsIn')}</span>
      <span className="font-display font-bold text-sm tabular-nums" style={{ color: 'var(--color-accent-text)' }}>{clock}</span>
    </div>
  )
}

function getTimeUntilMidnight() {
  const now = new Date()
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  const diff = midnight - now
  return {
    hours: Math.floor(diff / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  }
}
