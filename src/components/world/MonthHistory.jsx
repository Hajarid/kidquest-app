import React from 'react'
import treasureImg from '../../assets/world/treasure.png'
import { useLang } from '../../context/LangContext'

// A small strip of past months' trophies below the Karte header — so a fresh
// month's emptier map reads as "a new journey started" rather than "I lost my
// progress". One compact badge per past month: month abbreviation, coins
// earned that month, and the treasure glyph lit up only if that month's
// journey was fully completed.
export default function MonthHistory({ history = [], finalThreshold }) {
  const { t } = useLang()
  if (history.length === 0) return null

  return (
    <div className="mb-6">
      <p className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: 'var(--color-text-muted)' }}>
        {t('map.pastMonths')}
      </p>
      <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'thin' }}>
        {history.map(({ start, earned }) => {
          const complete = finalThreshold > 0 && earned >= finalThreshold
          const label = new Date(start).toLocaleDateString('de-DE', { month: 'short' })
          return (
            <div key={start} className="shrink-0 rounded-2xl px-3 py-2 flex flex-col items-center gap-1"
              style={{ background: 'var(--color-bg-card)', border: '1px solid var(--surface-line)', minWidth: 64 }}>
              <img src={treasureImg} alt="" aria-hidden="true" style={{
                width: 26, height: 26, objectFit: 'contain',
                filter: complete ? 'none' : 'grayscale(0.85) opacity(0.55)',
              }} />
              <span className="text-[11px] font-bold" style={{ color: 'var(--color-text-primary)' }}>{label}</span>
              <span className="text-[10px] font-semibold tabular-nums" style={{ color: 'var(--color-text-muted)' }}>{earned}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
