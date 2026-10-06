import React, { useEffect, useState } from 'react'
import { Bell, BookOpen, HeartHandshake, Shield } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Coin, HeartCoin } from '../common/Currency'
import styles from './PlayRules.module.css'

const card = { background: 'var(--color-bg-card)', border: '1px solid var(--surface-line)', color: 'var(--color-text-body)' }
const muted = { color: 'var(--color-text-muted)' }
const button = { background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }
const signed = n => `${n > 0 ? '+' : ''}${n}`

export default function PlayRules({ section, onSection, onRepair }) {
  const { playrules, ruleEvents, ruleUnread, rulesError, rulesLoading, acknowledgeRuleEvent, acknowledgeRuleEvents, activeRepair, refreshPlayrules } = useApp()
  useEffect(() => { refreshPlayrules() }, [refreshPlayrules])
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('earn')
  useEffect(() => {
    if (section !== 'messages') return
    const unreadIds = ruleEvents.filter(e => !(e.details || {}).childReadAt).map(e => e.id)
    if (unreadIds.length) acknowledgeRuleEvents(unreadIds).catch(() => {})
  }, [section, ruleEvents, acknowledgeRuleEvents])
  const filteredRules = playrules.filter(rule => filter === 'earn' ? rule.effect > 0 : rule.effect < 0)
  const acknowledge = async id => {
    setBusy(id); setError('')
    try { await acknowledgeRuleEvent(id) }
    catch { setError('Das hat nicht geklappt. Bitte versuche es noch einmal.') }
    finally { setBusy(null) }
  }
  return <section className="max-w-md mx-auto">
    <div className="text-center mb-5">
      <Shield className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--color-accent-text)' }} />
      <h2 className="font-display font-bold text-2xl">Spielregeln</h2>
    </div>
    <div className="flex gap-2 mb-5" role="tablist" aria-label="PlayRules">
      {[['rules', 'Regeln', BookOpen], ['messages', 'Mein Post', Bell]].map(([id, label, Icon]) =>
        <button key={id} role="tab" id={`rules-tab-${id}`} aria-controls={`rules-panel-${id}`} aria-selected={section === id}
          onClick={() => onSection(id)} className="flex-1 rounded-2xl py-3 font-bold text-sm flex items-center justify-center gap-2"
          style={section === id ? button : card}>
          <Icon className="w-4 h-4" />{label}{id === 'messages' && ruleUnread > 0 && <span aria-label={`${ruleUnread} ungelesen`}>({ruleUnread})</span>}
        </button>)}
    </div>
    {(error || rulesError) && <div role="alert" className="rounded-xl p-3 mb-4 text-sm" style={card}>
      <p>{error || rulesError}</p>
      <button onClick={() => { setError(''); refreshPlayrules() }} className="rounded-xl px-3 py-2 mt-2 font-bold" style={button}>Erneut laden</button>
    </div>}
    {rulesLoading ? <p role="status" style={muted}>PlayRules werden geladen …</p> :
      <div role="tabpanel" id={`rules-panel-${section}`} aria-labelledby={`rules-tab-${section}`}>
        {section === 'rules' ? <>
          <div className={styles.filters} role="group" aria-label="Regeln filtern">
            {[['earn', 'Münzen verdienen'], ['lose', 'Münzen verlieren']].map(([id, label]) =>
              <button key={id} className={styles.filter} data-kind={id} aria-pressed={filter === id}
                onClick={() => setFilter(id)}>{label}</button>)}
          </div>
          <section aria-label={filter === 'earn' ? 'Münzen verdienen' : 'Münzen verlieren'} className="space-y-3">
            {filteredRules.length === 0 && <p className="text-sm rounded-2xl p-4" style={card}>Noch keine Regeln</p>}
            {filteredRules.map(rule => <article key={rule.id} className={styles.rule} data-kind={rule.effect > 0 ? 'earn' : 'lose'}>
              <div className={styles.ruleBody}>
                <h3 className={styles.ruleTitle}>{rule.title}</h3>
                {rule.effect < 0 && rule.make_it_right && rule.recover_amount > 0 && <p className={styles.recovery}><HeartHandshake className="w-4 h-4 shrink-0" />Wiedergutmachung: bis zu +{rule.recover_amount}</p>}
              </div>
              <span className={styles.amount} aria-label={`${signed(rule.effect)} ${rule.currency === 'heart' ? 'Herzen' : 'Münzen'}`}>
                {rule.currency === 'heart' ? <HeartCoin size={24} /> : <Coin size={24} />}<span>{signed(rule.effect)}</span>
              </span>
            </article>)}
          </section>
        </> : <>
          {!ruleEvents.length && <div className="text-center rounded-2xl p-6" style={card}><Bell className="w-8 h-8 mx-auto mb-3" /><h3 className="font-bold">Noch keine Post</h3></div>}
          <div className="space-y-3">{ruleEvents.map(event => {
            const d = event.details || {}, recovery = event.type === 'repair_resolved'
            const amount = recovery ? d.recovered : d.effect
            const unread = !d.childReadAt
            return <article key={event.id} className="rounded-2xl p-4" style={card}>
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-2" style={muted}>
                    <time dateTime={event.created_at} className="text-xs">{new Date(event.created_at).toLocaleString('de-DE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>
                    {unread && <span className="rounded-full px-2 py-1 text-sm font-bold" style={button}>Neu</span>}
                  </div>
                  <h3 className="font-bold">{recovery ? 'Wiedergutmachen geschafft!' : amount > 0 ? 'Das hast du gut gemacht!' : 'Eine Regel wurde angewendet'}</h3>
                  <p className="mt-2 break-words">{d.ruleTitle}</p>
                  {d.reason && <p className="text-sm mt-2" style={muted}>{d.reason}</p>}
                  {Number.isFinite(d.before) && Number.isFinite(d.after) && <p className="text-sm mt-2" style={muted}>{d.before} → {d.after}</p>}
                </div>
                <div className="shrink-0 flex flex-col items-end gap-2">
                  <span className={styles.amount} aria-label={`${signed(amount || 0)} ${d.currency === 'heart' ? 'Herzen' : 'Münzen'}`}>
                    {d.currency === 'heart' ? <HeartCoin size={24} /> : <Coin size={24} />}<span>{signed(amount || 0)}</span>
                  </span>
                  {unread && <button disabled={busy !== null} onClick={() => acknowledge(event.id)} className={`${styles.acknowledge} text-sm font-bold disabled:opacity-50`}>{busy === event.id ? 'Wird gespeichert …' : 'Verstanden'}</button>}
                </div>
              </div>
              {activeRepair && d.repairId === activeRepair.id && (
                <div className="flex justify-end mt-3">
                  <button onClick={onRepair} className="rounded-xl px-4 py-3 text-sm font-bold" style={button}>{activeRepair.status === 'waiting' ? 'Wiedergutmachung ansehen' : 'Wiedergutmachen'}</button>
                </div>
              )}
            </article>
          })}</div>
        </>}
      </div>}
  </section>
}
