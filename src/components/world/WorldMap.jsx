import React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Lock } from 'lucide-react'
import ProgressBar from '../ProgressBar'
import { CurrencyIcon } from '../common/Currency'
import ChildAvatar from '../common/ChildAvatar'
import { getLevelArt } from '../../data/levelArt'
import { useLang } from '../../context/LangContext'
import { useThemeMode } from '../../context/ThemeModeContext'
import journeyBackground from '../../assets/world/journeyBackground.png'
import journeyBackgroundDark from '../../assets/world/journeyBackgroundDark.png'
import treasureImg from '../../assets/world/treasure.png'

// Unified, token-driven progression map (LANTERN world engine). Replaces the
// bespoke BiomeMap and PalaceView: ONE component renders any theme's milestone
// list as a winding journey trail, coloured entirely by tokens so Realm, Sky,
// Reef, Meadow — any world — look native without a per-theme component.

// Horizontal center position (% of trail width) for each milestone, keyed by
// its position in the journey (0 = first/easiest, rendered at the top —
// scrolling down tracks the child's progress). Repeats for worlds with more
// than 6 milestones. Alternating left/center/right reads as a winding path
// rather than a straight column, matching the floating-island reference.
const NODE_OFFSET = [20, 50, 80, 50, 20, 65]
const NODE_SIZE = 108
const NODE_COL_WIDTH = 124

// One soft brand tint per milestone so each island's name pill has its own
// identity, cycling through the palette for worlds with more milestones.
const NODE_TINT = [
  'color-mix(in srgb, var(--kq-green) 24%, var(--color-bg-card))',
  'color-mix(in srgb, var(--kq-purple-light) 26%, var(--color-bg-card))',
  'color-mix(in srgb, var(--kq-yellow) 30%, var(--color-bg-card))',
  'color-mix(in srgb, var(--kq-blue) 24%, var(--color-bg-card))',
  'color-mix(in srgb, var(--kq-orange) 26%, var(--color-bg-card))',
  'color-mix(in srgb, var(--kq-purple) 20%, var(--color-bg-card))',
]

// Point at parameter t (0-1) along the same cubic bezier the road draws, so
// the "you are here" marker sits exactly on the curve rather than just
// somewhere near it.
function bezierY(t) { return 150 * t * (1 - t) + 100 * t ** 3 }
function bezierX(x1, x2, t) {
  const mt = 1 - t
  return x1 * (mt ** 3 + 3 * mt ** 2 * t) + x2 * (3 * mt * t ** 2 + t ** 3)
}

// Dashed "road" segment between two consecutive nodes, curving from one's
// horizontal position to the next's. Coordinates are plain 0-100 percentages
// (an unscaled viewBox stretched to fill the actual box), so the curve always
// lines up with the nodes' own percentage-based positions regardless of
// viewport width. When `markerT` is given, this is the active segment —
// the one "you are here" marker (avatar in a highlighted circle) rides on
// it at that fraction of the way through, instead of a row of plain dots.
function RoadConnector({ x1, x2, markerT, avatar, currency }) {
  const showMarker = markerT != null
  const mx = showMarker ? bezierX(x1, x2, markerT) : 0
  const my = showMarker ? bezierY(markerT) : 0
  return (
    <div aria-hidden="true" style={{ position: 'relative', height: 56 }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%"
        style={{ position: 'absolute', inset: 0 }}>
        <path d={`M ${x1} 0 C ${x1} 50, ${x2} 50, ${x2} 100`} fill="none"
          stroke="var(--color-accent-soft)" strokeWidth="6" strokeDasharray="10 8"
          strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {showMarker && (
        <span className="absolute grid place-items-center rounded-full"
          style={{
            insetInlineStart: `${mx}%`, top: `${my}%`, transform: 'translate(-50%, -50%)',
            width: 42, height: 42, background: 'var(--color-bg-card)',
            boxShadow: '0 0 0 4px var(--color-accent-soft), 0 0 18px var(--color-accent-glow), 0 2px 6px rgba(0,0,0,0.3)',
          }}>
          {avatar ? <ChildAvatar avatar={avatar} size={36} /> : <CurrencyIcon currency={currency} size={22} />}
        </span>
      )}
    </div>
  )
}

export default function WorldMap({ milestones = [], monthlyEarned = 0, monthHistory = [], currency = 'coin', avatar }) {
  const { t } = useLang()
  const { mode } = useThemeMode()
  const reduce = useReducedMotion()
  const dark = mode === 'dark'
  const headerText = dark ? '#F3EEFF' : '#2B2410'
  const headerAccent = dark ? '#6EE7A8' : '#1E8449'
  const headerMuted = (alpha) => dark ? `rgba(243,238,255,${alpha})` : `rgba(43,36,16,${alpha})`

  // Current = the furthest milestone whose requirement is met, WITHIN this
  // month — the trail resets its unlocks every calendar month (see
  // `lastMonth` below for the "beat last month" comparison), while lifetime
  // total_earned elsewhere (reward-shop unlocking) is untouched.
  let currentIdx = 0
  milestones.forEach((m, i) => { if (monthlyEarned >= m.coinsRequired) currentIdx = i })
  const next = milestones[currentIdx + 1]
  const prevReq = milestones[currentIdx]?.coinsRequired || 0
  const toNext = next ? Math.max(0, next.coinsRequired - monthlyEarned) : 0
  const monthLabel = new Date().toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
  const lastMonth = monthHistory[monthHistory.length - 1]

  return (
    <div className="max-w-md mx-auto">
      {/* Journey header + progress to next milestone — illustrated sky/hill
          backdrop that swaps for a night sky in dark mode, so (like
          TaskList's "Today's Adventure" card) every text/track color here is
          a hardcoded tone tuned to sit on it, rather than the usual
          light/dark tokens. */}
      <div className="rounded-2xl p-4 mb-6 overflow-hidden" style={{
        backgroundImage: dark
          ? `linear-gradient(rgba(0,0,0,0.15), rgba(0,0,0,0.15)), url(${journeyBackgroundDark})`
          : `linear-gradient(rgba(255,255,255,0.4), rgba(255,255,255,0.4)), url(${journeyBackground})`,
        backgroundSize: 'cover', backgroundPosition: 'center',
        border: '1px solid var(--surface-line)',
      }}>
        <div className="flex items-center justify-between mb-0.5">
          <span className="font-display font-bold" style={{ color: headerText }}>{t('map.journey')}</span>
          <span className="font-display font-bold text-sm tabular-nums inline-flex items-center gap-1"
            style={{ color: headerAccent }}>
            <CurrencyIcon currency={currency} size={19} /> {monthlyEarned}
          </span>
        </div>
        <p className="text-xs font-medium mb-2 capitalize" style={{ color: headerMuted(0.65) }}>{monthLabel}</p>
        {next ? (
          <>
            <div className="flex items-center justify-between text-xs font-semibold mb-2" style={{ color: headerMuted(0.8) }}>
              <span>{next.name}</span>
              <span>{t('map.needCoins', { n: toNext })}</span>
            </div>
            <div className="relative" style={{
              '--color-accent-soft': dark ? 'rgba(255,255,255,0.28)' : 'rgba(110,110,110,0.45)', '--color-accent': '#3FAF56', paddingInlineEnd: 22,
            }}>
              <ProgressBar value={monthlyEarned - prevReq} max={next.coinsRequired - prevReq} label={t('map.needCoins', { n: toNext })} />
              <img src={treasureImg} alt="" aria-hidden="true" className="absolute"
                style={{
                  insetInlineEnd: -4, top: '50%', transform: 'translateY(-50%)', width: 26, height: 26,
                  objectFit: 'contain', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.35))',
                }} />
            </div>
          </>
        ) : (
          <p className="text-sm font-semibold" style={{ color: headerAccent }}>{t('map.allExplored')}</p>
        )}
        {lastMonth && (
          <p className="text-xs font-semibold mt-2" style={{ color: headerMuted(0.7) }}>
            {t('map.lastMonth', { n: lastMonth.earned })}
          </p>
        )}
      </div>

      {/* Winding trail of floating islands — first milestone at the top, so
          scrolling down tracks the child's progress. */}
      <ol className="relative">
        {milestones.map((m, i) => {
          const unlocked = monthlyEarned >= m.coinsRequired
          const isCurrent = i === currentIdx
          const art = getLevelArt(m.id)
          const offset = NODE_OFFSET[i % NODE_OFFSET.length]
          const tint = NODE_TINT[i % NODE_TINT.length]
          const hasNextNode = i < milestones.length - 1
          const nextOffset = hasNextNode ? NODE_OFFSET[(i + 1) % NODE_OFFSET.length] : null
          // The single "you are here" marker rides the segment leading away
          // from the current milestone, at the fraction of coins earned
          // toward the next one. If there's no next (everything unlocked),
          // it stays put on the last island instead.
          const markerT = (isCurrent && next && hasNextNode)
            ? Math.min(1, Math.max(0, (monthlyEarned - prevReq) / Math.max(1, next.coinsRequired - prevReq)))
            : null

          return (
            <motion.li key={m.id}
              initial={reduce ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(i * 0.06, 0.36) }}>
              <div className="relative flex flex-col items-center"
                style={{ width: NODE_COL_WIDTH, marginInlineStart: `${offset}%`, transform: 'translateX(-50%)' }}>
                <div className="relative" style={{ width: NODE_SIZE, height: NODE_SIZE }}>
                  {art ? (
                    <img src={art} alt="" className="w-full h-full object-contain"
                      style={{
                        filter: unlocked
                          ? (isCurrent ? 'drop-shadow(0 0 16px var(--color-accent-glow))' : 'none')
                          : 'grayscale(0.85)',
                      }} />
                  ) : (
                    <div className="w-full h-full rounded-full grid place-items-center"
                      style={{
                        fontSize: 44, background: 'var(--color-accent-soft)',
                        filter: unlocked ? 'none' : 'grayscale(0.5)',
                        boxShadow: isCurrent ? '0 0 0 4px var(--color-accent-soft), 0 0 20px var(--color-accent-glow)' : 'none',
                      }}>
                      {unlocked ? m.icon : <Lock className="w-6 h-6" style={{ color: 'var(--color-locked)' }} />}
                    </div>
                  )}
                  {art && !unlocked && (
                    <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
                      <Lock className="w-6 h-6" style={{ color: '#fff', filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.6))' }} />
                    </span>
                  )}
                </div>

                <span className="font-display font-bold text-xs px-3 py-1.5 rounded-full text-center whitespace-nowrap"
                  style={{
                    marginTop: -10, maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis',
                    background: tint, color: 'var(--color-text-primary)',
                    border: `1px solid ${isCurrent ? 'var(--color-accent)' : 'var(--surface-line)'}`,
                    boxShadow: 'var(--shadow-1, 0 1px 3px rgba(0,0,0,0.12))',
                  }}>
                  {m.name}
                </span>
                {!unlocked && (
                  <div className="text-[11px] font-medium mt-1" style={{ color: 'var(--color-text-muted)', textAlign: 'center' }}>
                    {t('map.needCoins', { n: m.coinsRequired - monthlyEarned })}
                  </div>
                )}
              </div>

              {hasNextNode && (
                <RoadConnector x1={offset} x2={nextOffset} markerT={markerT} avatar={avatar} currency={currency} />
              )}
            </motion.li>
          )
        })}

        {/* The treasure at the end of the road — the ultimate payoff, reached
            once the final milestone is unlocked. Not a real milestone (no
            coin threshold of its own), so it's locked/grayscale exactly when
            the last milestone still is, and unlocks with it. */}
        {milestones.length > 0 && (() => {
          const lastIdx = milestones.length - 1
          const lastOffset = NODE_OFFSET[lastIdx % NODE_OFFSET.length]
          const treasureOffset = NODE_OFFSET[milestones.length % NODE_OFFSET.length]
          const treasureUnlocked = monthlyEarned >= milestones[lastIdx].coinsRequired
          return (
            <motion.li
              initial={reduce ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(milestones.length * 0.06, 0.4) }}>
              <RoadConnector x1={lastOffset} x2={treasureOffset} avatar={avatar} currency={currency} />
              <div className="relative flex flex-col items-center"
                style={{ width: NODE_COL_WIDTH, marginInlineStart: `${treasureOffset}%`, transform: 'translateX(-50%)' }}>
                <div className="relative" style={{ width: NODE_SIZE + 20, height: NODE_SIZE + 20 }}>
                  <img src={treasureImg} alt="" className="w-full h-full object-contain"
                    style={{ filter: treasureUnlocked ? 'drop-shadow(0 0 18px var(--color-accent-glow))' : 'grayscale(0.85)' }} />
                  {!treasureUnlocked && (
                    <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
                      <Lock className="w-6 h-6" style={{ color: '#fff', filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.6))' }} />
                    </span>
                  )}
                  {treasureUnlocked && (
                    <span className="absolute grid place-items-center rounded-full"
                      style={{
                        top: -6, insetInlineEnd: -6, width: 36, height: 36,
                        background: 'var(--color-bg-card)',
                        boxShadow: '0 0 0 4px var(--color-accent-soft), 0 0 18px var(--color-accent-glow), 0 2px 6px rgba(0,0,0,0.3)',
                      }}>
                      {avatar ? <ChildAvatar avatar={avatar} size={30} /> : <CurrencyIcon currency={currency} size={20} />}
                    </span>
                  )}
                </div>
                <span className="font-display font-bold text-xs px-3 py-1.5 rounded-full text-center whitespace-nowrap"
                  style={{
                    marginTop: -10, maxWidth: 150,
                    background: 'color-mix(in srgb, var(--kq-yellow) 32%, var(--color-bg-card))',
                    color: 'var(--color-text-primary)',
                    border: `1px solid ${treasureUnlocked ? 'var(--color-accent)' : 'var(--surface-line)'}`,
                    boxShadow: 'var(--shadow-1, 0 1px 3px rgba(0,0,0,0.12))',
                  }}>
                  {t('map.treasure')}
                </span>
              </div>
            </motion.li>
          )
        })()}
      </ol>
    </div>
  )
}
