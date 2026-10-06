import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import ErrorBoundary from './components/common/ErrorBoundary'
import { CoinFlightProvider } from './components/common/CoinFlight'
import { LangProvider } from './context/LangContext'
import { AuthProvider } from './context/AuthContext'
import { AppProvider } from './context/AppContext'
import { ThemeModeProvider } from './context/ThemeModeContext'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/global.css'

// Set initial dir/lang from stored preference
const storedLang = localStorage.getItem('kq-lang') || 'en'
document.documentElement.dir = storedLang === 'ar' ? 'rtl' : 'ltr'
document.documentElement.lang = storedLang

// Service worker is currently DISABLED + actively unregistered. It was causing
// navigation regressions (blank page until refresh) in combination with the
// AnimatePresence route transitions. Push notifications are off until we sort
// that out — we still clean up any SW that browsers installed during the brief
// window it was enabled, so existing users recover without a manual reset.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations()
    .then(regs => regs.forEach(r => r.unregister()))
    .catch(() => {})
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeModeProvider>
          <LangProvider>
            <AuthProvider>
              <AppProvider>
                <CoinFlightProvider>
                  <App />
                </CoinFlightProvider>
              </AppProvider>
            </AuthProvider>
          </LangProvider>
        </ThemeModeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
)
