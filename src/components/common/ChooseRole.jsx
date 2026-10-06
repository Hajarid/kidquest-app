import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../../context/LangContext'
import parentRole from '../../assets/enroll/parent-role.webp'
import childRole from '../../assets/enroll/child-role.webp'

const INK = '#3A2E12'
const IMAGES = { parent: parentRole, child: childRole }

// Figma "02 - Choose Role" — the entry point for someone who already has an
// account (Welcome's "I already have an account"). Picking a role routes to
// that role's own login form; enrolling a new family bypasses this screen
// entirely, since /enroll is inherently the parent's flow.
export default function ChooseRole({ onPick }) {
  const { t } = useLang()
  const navigate = useNavigate()
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-10 px-6 relative"
      style={{ background: 'linear-gradient(180deg, #E9F7EC 0%, #F5FBF3 55%, #EFF9E9 100%)' }}>
      <button
        onClick={() => navigate('/')}
        aria-label={t('login.back')}
        className="absolute top-4 start-4 px-3.5 py-2 rounded-full text-sm font-semibold transition-colors"
        style={{ color: INK, background: 'rgba(255,255,255,0.7)' }}
      >
        ← {t('login.back')}
      </button>

      {['parent', 'child'].map(role => (
        <button key={role} onClick={() => onPick(role)} className="flex flex-col items-center gap-2">
          <img src={IMAGES[role]} alt="" className="h-40 w-auto object-contain drop-shadow-md" />
          <span className="font-bold text-lg" style={{ color: INK }}>{t(`role.${role}`)}</span>
        </button>
      ))}
    </div>
  )
}
