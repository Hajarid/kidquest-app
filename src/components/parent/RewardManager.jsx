import React, { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { Trash2, Edit3, Save, X, Gift, Lock, Unlock, Check, Plus } from 'lucide-react'
import { Coin } from '../common/Currency'
import { REWARD_CATALOG } from '../../data/rewardCatalog'
import { getRewardArt } from '../../data/rewardArt'

const muted   = { color: 'var(--color-text-muted)' }
const body    = { color: 'var(--color-text-body)' }
const primary = { color: 'var(--color-text-primary)' }
const accent  = { color: 'var(--color-accent)' }
const accentButton = { background: 'var(--color-accent)', color: 'var(--color-bg-page)' }
const ghostButton  = { background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }
const inputStyle   = { background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }

// Parents choose from the suggestions (REWARD_CATALOG) and set the coin cost.
// They cannot write their own reward, so every shop item has a picture.
export default function RewardManager() {
  const { rewards, addReward, updateReward, removeReward } = useApp()
  const { t } = useLang()
  const [costs, setCosts] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ cost: 20, approvalRequired: true })

  const addedNames = new Set(rewards.map(r => r.name))

  const handleAdd = (item) => {
    const cost = parseInt(costs[item.name], 10)
    if (!cost || cost < 1) return
    addReward({ name: item.name, icon: item.icon, cost, category: item.category, approvalRequired: true })
    setCosts(prev => ({ ...prev, [item.name]: '' }))
  }

  const startEdit = (reward) => {
    setEditForm({ cost: reward.cost, approvalRequired: reward.approval_required ?? true })
    setEditingId(reward.id)
  }

  const handleUpdate = (reward) => {
    updateReward(reward.id, {
      name: reward.name, icon: reward.icon, category: reward.category,
      cost: editForm.cost, approvalRequired: editForm.approvalRequired,
    })
    setEditingId(null)
  }

  const sortedRewards = [...rewards].sort((a, b) => a.cost - b.cost)

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-lg flex items-center gap-2 mb-1" style={primary}>
          <Gift className="w-5 h-5" style={accent} /> {t('reward.title')}
        </h3>
        <p className="text-sm" style={muted}>{t('reward.suggestionsHint')}</p>
      </div>

      {/* Suggestions: pick a picture, set the coins, add */}
      <div>
        <h4 className="font-semibold text-sm mb-2" style={body}>{t('reward.suggestions')}</h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {REWARD_CATALOG.map(item => {
            const added = addedNames.has(item.name)
            const art = getRewardArt(item.name)
            return (
              <div key={item.name} className="parent-card p-3 flex flex-col items-center gap-2">
                {art
                  ? <img src={art} alt="" className="w-20 h-20 object-contain" />
                  : <span className="text-4xl" aria-hidden="true">{item.icon}</span>}
                <p className="text-sm font-medium text-center" style={body}>{item.name}</p>
                {added ? (
                  <span className="text-xs font-semibold inline-flex items-center gap-1" style={accent}>
                    <Check className="w-3.5 h-3.5" /> {t('reward.added')}
                  </span>
                ) : (
                  <div className="w-full space-y-2">
                    <input type="number" min="1" max="500" value={costs[item.name] ?? ''}
                      placeholder={t('reward.costPlaceholder')}
                      onChange={e => setCosts(prev => ({ ...prev, [item.name]: e.target.value }))}
                      className="w-full px-2 py-1.5 rounded-xl text-sm text-center focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                      style={inputStyle} />
                    <button onClick={() => handleAdd(item)}
                      disabled={!(parseInt(costs[item.name], 10) >= 1)}
                      className="parent-btn w-full py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                      style={accentButton}>
                      <Plus className="w-4 h-4" /> {t('reward.addBtn')}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Rewards already in the kid's shop */}
      <div>
        <h4 className="font-semibold text-sm mb-2" style={body}>{t('reward.inShop')}</h4>
        {sortedRewards.length === 0 && (
          <p className="text-sm" style={muted}>{t('reward.emptyShop')}</p>
        )}
        <div className="space-y-2">
          {sortedRewards.map(reward => (
            <div key={reward.id} className="parent-card p-3">
              {editingId === reward.id ? (
                <div className="space-y-3">
                  <p className="font-medium" style={body}>{reward.name}</p>
                  <div className="flex gap-3 items-end">
                    <div>
                      <label className="text-sm font-medium block mb-1" style={muted}>{t('reward.cost')}</label>
                      <input type="number" min="1" max="500" value={editForm.cost}
                        onChange={e => setEditForm({ ...editForm, cost: parseInt(e.target.value, 10) || 1 })}
                        className="w-24 px-3 py-2 rounded-xl text-sm text-center focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)]"
                        style={inputStyle} />
                    </div>
                    <label className="flex items-center gap-2 text-sm cursor-pointer select-none pb-2" style={body}>
                      <input type="checkbox" checked={editForm.approvalRequired}
                        onChange={e => setEditForm({ ...editForm, approvalRequired: e.target.checked })}
                        className="w-4 h-4 accent-[color:var(--color-accent)]" />
                      {t('reward.approvalRequired')}
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleUpdate(reward)}
                      className="parent-btn px-4 py-2 text-sm font-bold flex items-center gap-1" style={accentButton}>
                      <Save className="w-4 h-4" /> {t('reward.save')}
                    </button>
                    <button onClick={() => setEditingId(null)}
                      className="parent-btn px-4 py-2 text-sm flex items-center gap-1" style={ghostButton}>
                      <X className="w-4 h-4" /> {t('reward.cancel')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  {getRewardArt(reward.name)
                    ? <img src={getRewardArt(reward.name)} alt="" className="w-12 h-12 object-contain flex-shrink-0" />
                    : <span className="text-2xl">{reward.icon}</span>}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate" style={body}>{reward.name}</p>
                    <p className="text-xs flex items-center gap-1.5" style={muted}>
                      {reward.approval_required === false
                        ? <><Unlock className="w-3 h-3" /> {t('reward.noApproval')}</>
                        : <><Lock className="w-3 h-3" /> {t('reward.approvalRequired')}</>}
                    </p>
                  </div>
                  <span className="text-sm font-semibold px-2 py-1 rounded-lg inline-flex items-center gap-1"
                    style={{ color: 'var(--color-accent-text)', background: 'var(--color-accent-soft)' }}>
                    {reward.cost} <Coin size={17} />
                  </span>
                  <button onClick={() => startEdit(reward)}
                    className="p-2 rounded-lg transition-colors hover:bg-[color:var(--color-accent-soft)]" aria-label={t('reward.save')}>
                    <Edit3 className="w-4 h-4" style={muted} />
                  </button>
                  <button onClick={() => removeReward(reward.id)}
                    className="p-2 rounded-lg transition-colors hover:bg-[rgba(248,113,113,0.15)]" aria-label="delete">
                    <Trash2 className="w-4 h-4" style={{ color: 'var(--color-danger)' }} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
