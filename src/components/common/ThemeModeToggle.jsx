import React from 'react'
import { Sun, Moon } from 'lucide-react'
import { useThemeMode } from '../../context/ThemeModeContext'
import { useLang } from '../../context/LangContext'

// Position-agnostic: callers place it inside their own header alongside other
// controls. `variant="glass"` matches the translucent glass header style used
// on Login / Home / WaitingApproval. `variant="solid"` matches the parent
// dashboard / admin styling. `variant="pixel"` matches the Realm pixel buttons.
export default function ThemeModeToggle({ variant = 'solid', className = '' }) {
  const { mode, toggle } = useThemeMode()
  const { t } = useLang()
  const isDark = mode === 'dark'
  const label = isDark ? t('mode.switchToLight') : t('mode.switchToDark')
  const Icon = isDark ? Sun : Moon

  if (variant === 'glass') {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        title={label}
        className={`w-10 h-10 glass rounded-full flex items-center justify-center text-white/90 hover:text-white transition-colors ${className}`}
      >
        <Icon className="w-4 h-4" />
      </button>
    )
  }

  if (variant === 'pixel') {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        title={label}
        className={`pixel-btn px-2.5 py-2 bg-craft-stone text-white ${className}`}
      >
        <Icon className="w-4 h-4" />
      </button>
    )
  }

  // Default solid: matches parent / admin chip styling.
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95 ${className}`}
      style={{
        background: 'var(--color-bg-card)',
        color: 'var(--color-text-body)',
        border: '1px solid var(--color-accent-soft)',
        boxShadow: 'var(--shadow-1)',
      }}
    >
      <Icon className="w-4 h-4" />
    </button>
  )
}
