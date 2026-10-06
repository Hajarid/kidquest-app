import React from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import { Clock } from 'lucide-react'
import kidquestMark from '../assets/brand/kidquest-mark.png'

const CREAM = '#FBF7F1'
const MUTED = '#6B6B76'

export default function WaitingApproval() {
  const { logout } = useAuth()
  const { t } = useLang()

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4" style={{ background: CREAM }}>
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-sm"
      >
        <div className="flex justify-center mb-7">
          <img src={kidquestMark} alt="" className="w-16 h-16" />
        </div>
        <div
          className="rounded-3xl p-8 text-center"
          style={{ background: '#FFFFFF', boxShadow: '0 20px 45px -20px rgba(0,0,0,0.18)', border: '1px solid rgba(0,0,0,0.06)' }}
        >
          <div
            className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center"
            style={{ background: 'rgba(124,58,237,0.1)' }}
          >
            <Clock className="w-9 h-9 animate-pulse" style={{ color: '#B45309' }} />
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: '#2B2B33' }}>
            {t('approval.waitTitle')}
          </h2>
          <p className="mb-6" style={{ color: MUTED }}>
            {t('approval.waitMessage')}
          </p>
          <button
            onClick={logout}
            className="px-6 py-2.5 rounded-xl transition-colors text-sm font-semibold"
            style={{ background: 'rgba(0,0,0,0.05)', color: '#2B2B33' }}
          >
            {t('app.signOut')}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
