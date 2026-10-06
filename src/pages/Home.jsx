import React from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import { Shield, LogOut, ShieldCheck, ChevronRight } from 'lucide-react'
import { CurrencyIcon } from '../components/common/Currency'
import WorldEmblem from '../components/common/WorldEmblem'
import { LogoMark } from '../components/common/Logo'
import ThemeModeToggle from '../components/common/ThemeModeToggle'
import { resolveTheme } from '../data/themes'

// One character marker — emblem floating in the warm scene with the kid's name
// below in their world's typography. No card frame: data-theme cascades tokens
// (font, accent color, currency) so each marker reads as "their world" without
// a rectangle around it.
function CharacterMarker({
  kid, theme, onClick, nameFontClass, currencyIcon, currencyLabel,
  ctaLabel, seedPhase, reduce,
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      data-theme={theme}
      whileHover={reduce ? undefined : { scale: 1.03 }}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
      aria-label={`${kid.name} — ${ctaLabel}`}
      className="relative flex flex-col items-center justify-center gap-3 group p-4 sm:p-6
                 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 rounded-3xl"
    >
      {/* Soft halo in the marker's accent color — gold for Realm, rose for Sky */}
      <span
        aria-hidden
        className="marker-halo"
        style={{ background: 'radial-gradient(circle, var(--color-accent-glow) 0%, transparent 65%)' }}
      />

      {/* Bobbing illustrated world portal */}
      <motion.div
        aria-hidden
        animate={reduce ? undefined : { y: [-6, 6, -6] }}
        transition={{ duration: 4, ease: 'easeInOut', repeat: Infinity, delay: seedPhase }}
        className="relative z-10 w-36 h-36 sm:w-44 sm:h-44
                   drop-shadow-[0_12px_30px_rgba(0,0,0,0.35)]
                   transition-transform duration-300 group-hover:-translate-y-1"
      >
        <WorldEmblem theme={theme} size="100%" />
      </motion.div>

      {/* Kid's name — themed font from data-theme */}
      <p
        className={`relative z-10 mt-1 text-3xl sm:text-4xl font-extrabold text-center tracking-wide ${nameFontClass}`}
        style={{ color: 'var(--color-text-primary)' }}
      >
        {kid.name}
      </p>

      {/* Currency chip */}
      <div
        className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold tabular-nums"
        style={{
          background: 'var(--color-accent-soft)',
          color: 'var(--color-accent)',
        }}
      >
        <CurrencyIcon currency={currencyIcon} size={19} />
        {kid.coins} {currencyLabel}
      </div>

      {/* Subtle CTA — the whole button is tappable; this is just visual affordance */}
      <span
        className="relative z-10 inline-flex items-center gap-1 text-xs font-semibold opacity-70
                   group-hover:opacity-100 group-hover:gap-1.5 transition-all"
        style={{ color: 'var(--color-accent)' }}
      >
        {ctaLabel}
        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
      </span>
    </motion.button>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const { children, pendingApprovals } = useApp()
  const { user, logout } = useAuth()
  const { t } = useLang()
  const reduce = useReducedMotion()

  return (
    <div className="warm-hub min-h-screen w-full relative overflow-hidden flex flex-col">

      {/* Top chrome — small frosted pills tucked into corners. chrome-pill is
          mode-aware via tokens, so it's legible against the warm gradient in
          both dark and light. The empty leading div keeps the wordmark
          centered via justify-between now that there's no language switcher. */}
      <header className="relative z-30 flex items-center justify-between gap-2 p-3 sm:p-4">
        <div aria-hidden="true" />

        {/* Wordmark — desktop only so mobile chrome stays uncluttered */}
        <div className="hidden sm:flex items-center gap-2 opacity-90">
          <LogoMark size={26} animated={false} glow={false} />
          <span
            className="font-display text-sm uppercase tracking-[0.18em] font-bold"
            style={{ color: 'var(--color-text-body)' }}
          >
            {t('app.name')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ThemeModeToggle />
          <button
            onClick={() => { logout(); navigate('/login') }}
            className="chrome-pill w-10 h-10 rounded-full flex items-center justify-center"
            aria-label={t('app.signOut')}
            title={t('app.signOut')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main — one character marker per child, resolved through the theme
          registry so any family shape works (1–4 kids, repeated themes).
          flex-col on mobile → wrapping row on md+. No card frames, no splits. */}
      <main className="relative z-10 flex-1 flex flex-col md:flex-row md:flex-wrap items-center justify-evenly
                       gap-4 md:gap-12 px-4 pb-6">
        {children.map((kid, i) => {
          const theme = resolveTheme(kid.theme)
          return (
            <CharacterMarker
              key={kid.id}
              kid={kid}
              theme={theme.tokenTheme}
              onClick={() => navigate(`/kid/${kid.id}`)}
              nameFontClass={theme.nameFontClass}
              currencyIcon={theme.currency}
              currencyLabel={t(theme.currencyLabelKey)}
              ctaLabel={t(theme.ctaKey)}
              seedPhase={(i % 3) * 0.7}
              reduce={reduce}
            />
          )
        })}
      </main>

      {/* Bottom chrome — parent + admin as small pills, same chrome-pill style
          as the top, so they're legible everywhere and don't compete with the
          kids' worlds visually. */}
      <footer className="relative z-30 flex items-center justify-center gap-2 p-4 sm:p-5">
        <motion.button
          onClick={() => navigate('/parent')}
          whileHover={reduce ? undefined : { scale: 1.03 }}
          whileTap={reduce ? undefined : { scale: 0.97 }}
          className="chrome-pill relative inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold"
        >
          <Shield className="w-4 h-4" />
          <span>{t('home.parentDashboard')}</span>
          {pendingApprovals.length > 0 && (
            <span
              className="absolute -top-2 ltr:-right-2 rtl:-left-2 min-w-6 h-6 px-1.5 rounded-full
                         bg-rose-500 text-white text-xs font-bold flex items-center justify-center
                         shadow-lg pending-pulse"
            >
              {pendingApprovals.length}
            </span>
          )}
        </motion.button>

        {user?.is_admin && (
          <motion.button
            onClick={() => navigate('/admin')}
            whileHover={reduce ? undefined : { scale: 1.03 }}
            whileTap={reduce ? undefined : { scale: 0.97 }}
            className="chrome-pill inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold"
            aria-label={t('admin.title')}
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="hidden sm:inline">{t('admin.title')}</span>
          </motion.button>
        )}
      </footer>
    </div>
  )
}
