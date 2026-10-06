import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'

// Global light/dark mode for the whole app. Persists to localStorage; before
// the user has expressed a preference, follows the OS (prefers-color-scheme)
// and listens for OS changes. The FOUC script in index.html sets data-mode on
// <html> synchronously BEFORE this provider mounts, so first paint is correct.

const ThemeModeContext = createContext(null)
const STORAGE_KEY = 'kq-mode'

function readInitialMode() {
  if (typeof document === 'undefined') return 'dark'
  // Trust the FOUC script's decision (it consulted both storage + matchMedia).
  return document.documentElement.dataset.mode === 'light' ? 'light' : 'dark'
}

function readUserPref() {
  try { return localStorage.getItem(STORAGE_KEY) } catch { return null }
}

export function ThemeModeProvider({ children }) {
  const [mode, setModeState] = useState(readInitialMode)
  const [hasUserPref, setHasUserPref] = useState(() => !!readUserPref())

  const apply = useCallback((m) => {
    document.documentElement.setAttribute('data-mode', m)
    setModeState(m)
  }, [])

  const setMode = useCallback((m) => {
    apply(m)
    try { localStorage.setItem(STORAGE_KEY, m) } catch { /* private mode etc. */ }
    setHasUserPref(true)
  }, [apply])

  const toggle = useCallback(() => {
    setMode(mode === 'dark' ? 'light' : 'dark')
  }, [mode, setMode])

  // Follow the OS while the user hasn't set an explicit preference.
  useEffect(() => {
    if (hasUserPref || typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = (e) => apply(e.matches ? 'light' : 'dark')
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [hasUserPref, apply])

  return (
    <ThemeModeContext.Provider value={{ mode, setMode, toggle, hasUserPref }}>
      {children}
    </ThemeModeContext.Provider>
  )
}

export function useThemeMode() {
  const ctx = useContext(ThemeModeContext)
  if (!ctx) throw new Error('useThemeMode must be inside ThemeModeProvider')
  return ctx
}
