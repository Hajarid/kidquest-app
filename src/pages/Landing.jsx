import React from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useLang } from '../context/LangContext'
import kidquestMark from '../assets/brand/kidquest-mark.png'

// Public front door (Figma "Main Screen" — Welcome). Deliberately minimal —
// this is the very first thing a stranger sees, so it makes exactly one
// decision easy: enroll a new family, or sign back in to an existing one.
export default function Landing() {
  const navigate = useNavigate()
  const { t } = useLang()

  return (
    <div className="min-h-screen w-full flex flex-col" style={{ background: '#FDF6E3' }}>
      <div className="flex-1 flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="w-full max-w-sm flex flex-col items-center text-center gap-6"
        >
          <img src={kidquestMark} alt="" className="w-28 h-28" />

          <div>
            <h1 className="font-display font-bold text-3xl text-gradient-kidquest">{t('app.name')}</h1>
            <p className="mt-2 text-base" style={{ color: '#8A7A50' }}>{t('welcome.subtitle')}</p>
          </div>

          <div className="w-full flex flex-col gap-3 mt-4">
            <button onClick={() => navigate('/login')}
              className="w-full py-3.5 rounded-2xl font-semibold text-base transition-colors"
              style={{ background: '#FFFFFF', color: '#3A2E12', border: '1px solid rgba(0,0,0,0.1)' }}>
              {t('landing.haveAccount')}
            </button>
            <button onClick={() => navigate('/enroll')}
              className="w-full py-3.5 font-semibold text-base text-white"
              style={{
                background: 'var(--btn-gradient)',
                borderRadius: 'var(--btn-radius)',
                boxShadow: '0 8px 20px -8px var(--btn-gradient-shadow), var(--btn-gradient-inset)',
              }}>
              {t('landing.getStarted')}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
