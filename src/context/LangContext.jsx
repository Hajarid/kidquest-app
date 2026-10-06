import React, { createContext, useContext, useCallback } from 'react'
import { translations } from '../i18n/translations'

const LangContext = createContext(null)

// German-only build (thesis defense in Germany) — 'lang' and 'setLang' stay
// in the context shape so no call site needs to change, but there is only
// one language here. See translations.js for why.
export function LangProvider({ children }) {
  const lang = 'de'
  const setLang = useCallback(() => {}, [])

  const t = useCallback((key, vars) => {
    let str = translations.de[key] || key
    if (vars) {
      Object.entries(vars).forEach(([k, v]) => {
        str = str.replace(`{${k}}`, v)
      })
    }
    return str
  }, [])

  const dir = 'ltr'

  return (
    <LangContext.Provider value={{ lang, setLang, t, dir }}>
      {children}
    </LangContext.Provider>
  )
}

export function useLang() {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useLang must be used within LangProvider')
  return ctx
}
