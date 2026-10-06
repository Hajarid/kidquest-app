import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authApi } from '../api/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)       // parent user object
  const [child, setChild] = useState(null)      // child user object (when kid logged in)
  const [isChild, setIsChild] = useState(false)
  const [loading, setLoading] = useState(true)

  // On mount, restore session from stored token
  useEffect(() => {
    const token = localStorage.getItem('kq-token')
    if (!token) { setLoading(false); return }

    authApi.me()
      .then((data) => {
        if (data.isChild) {
          setChild(data.child)
          setIsChild(true)
        } else {
          setUser(data.user)
          setIsChild(false)
        }
      })
      .catch((err) => {
        // Only a rejected token means the session is dead — a network blip
        // at startup must not permanently log the user out.
        if (err.status === 401 || err.status === 403) {
          localStorage.removeItem('kq-token')
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email, password) => {
    const { token, user: u } = await authApi.login(email, password)
    localStorage.setItem('kq-token', token)
    setUser(u)
    setChild(null)
    setIsChild(false)
    return u
  }, [])

  const childLogin = useCallback(async (username, password) => {
    const { token, child: c } = await authApi.childLogin(username, password)
    localStorage.setItem('kq-token', token)
    setChild(c)
    setUser(null)
    setIsChild(true)
    return c
  }, [])

  const register = useCallback(async (data) => {
    const { token, user: u } = await authApi.register(data)
    localStorage.setItem('kq-token', token)
    setUser(u)
    setChild(null)
    setIsChild(false)
    return u
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('kq-token')
    setUser(null)
    setChild(null)
    setIsChild(false)
  }, [])

  const updatePin = useCallback(async (pin) => {
    await authApi.updatePin(pin)
    // PIN value is never stored client-side; just record that one is now set.
    setUser(prev => ({ ...prev, pinSet: true }))
  }, [])

  // First-run: set PIN + mint a recovery code (returned once for display).
  const setupPin = useCallback(async (pin) => {
    const { recoveryCode } = await authApi.setupPin(pin)
    setUser(prev => ({ ...prev, pinSet: true }))
    return recoveryCode || null
  }, [])

  // Forgot-PIN: verify recovery code, set a new PIN, get a fresh recovery code.
  const recoverPin = useCallback(async (recoveryCode, newPin) => {
    const { recoveryCode: next } = await authApi.recoverPin(recoveryCode, newPin)
    setUser(prev => ({ ...prev, pinSet: true }))
    return next || null
  }, [])

  return (
    <AuthContext.Provider value={{
      user, child, isChild, loading,
      login, childLogin, register, logout, updatePin, setupPin, recoverPin,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
