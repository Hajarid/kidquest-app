import React from 'react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { Gift, ShoppingBag } from 'lucide-react'

const muted = { color: 'var(--color-text-muted)' }
const body = { color: 'var(--color-text-body)' }
const primary = { color: 'var(--color-text-primary)' }
const accent = { color: 'var(--color-accent)' }

export default function RedeemedRewards() {
  const { redemptions } = useApp()
  const { t } = useLang()

  if (redemptions.length === 0) {
    return (
      <div className="parent-card p-6 text-center">
        <ShoppingBag className="w-12 h-12 mx-auto mb-3" style={muted} />
        <p style={muted}>{t('redeemed.none')}</p>
        <p className="text-sm mt-1" style={{ ...muted, opacity: 0.7 }}>{t('redeemed.noneHint')}</p>
      </div>
    )
  }

  const byChild = {}
  redemptions.forEach(item => {
    const key = item.child_id
    if (!byChild[key]) byChild[key] = { name: item.child_name, items: [] }
    byChild[key].items.push(item)
  })

  return (
    <div className="space-y-6">
      <p className="text-sm" style={muted}>{t('redeemed.info')}</p>

      {Object.entries(byChild).map(([childId, { name, items }]) => (
        <div key={childId}>
          <div className="flex items-center gap-2 mb-3">
            <h3 className="font-semibold" style={primary}>{t('redeemed.purchases', { name })}</h3>
            <span className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
              {t('redeemed.items', { count: items.length })}
            </span>
          </div>

          <div className="space-y-2">
            {items.map(item => (
              <div key={item.id} className="parent-card p-3 flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: 'var(--color-accent-soft)' }}>
                  <Gift className="w-5 h-5" style={accent} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium" style={body}>{item.reward_name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-medium" style={accent}>{t('redeemed.spent', { cost: item.cost })}</span>
                    <span className="text-xs" style={{ ...muted, opacity: 0.5 }}>•</span>
                    <span className="text-xs" style={{ ...muted, opacity: 0.7 }}>
                      {new Date(item.redeemed_at).toLocaleDateString()} at {new Date(item.redeemed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <Gift className="w-4 h-4" style={accent} />
                  <span className="font-medium" style={accent}>{item.given ? t('redeemed.given') : t('redeemed.toGive')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
