import React, { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useAuth } from './AuthContext'
import { authApi } from '../api/auth'
import { childrenApi } from '../api/children'
import { dutiesApi } from '../api/duties'
import { rewardsApi } from '../api/rewards'
import { tasksApi } from '../api/tasks'
import { coinsApi } from '../api/coins'
import { activityApi } from '../api/activity'
import { playrulesApi } from '../api/playrules'
import { statsApi } from '../api/stats'

export const AppContext = createContext(null)

function normalizeChild(c) {
  return { ...c, totalEarned: c.total_earned ?? c.totalEarned ?? 0, hearts: c.hearts ?? 0 }
}

export function AppProvider({ children: reactChildren }) {
  const { user, child: authChild, isChild } = useAuth()

  const [children, setChildren] = useState([])
  const [duties, setDuties] = useState([])
  const [rewards, setRewards] = useState([])
  const [pendingApprovals, setPendingApprovals] = useState([])
  const [activityLog, setActivityLog] = useState([])
  const [redemptions, setRedemptions] = useState([])
  const [todayTasksMap, setTodayTasksMap] = useState({})
  const [isParentAuth, setIsParentAuth] = useState(false)
  const [loading, setLoading] = useState(true)
  const [playrules, setPlayrules] = useState([])           // parent: the family's Rule Book
  const [pendingRepairs, setPendingRepairs] = useState([]) // parent: repairs awaiting review
  const [activeRepair, setActiveRepair] = useState(null)   // child: their own open Make-It-Right
  const [statsCache, setStatsCache] = useState({})         // "childId:unit:limit" -> { periods }

  const [ruleEvents, setRuleEvents] = useState([])
  const [ruleUnread, setRuleUnread] = useState(0)
  const [rulesError, setRulesError] = useState('')
  const [rulesLoading, setRulesLoading] = useState(true)
  const refreshRulesRef = useRef(null)
  const refreshPlayrules = useCallback(() => refreshRulesRef.current?.(), [])

  // Poll only while visible; ignore responses from a previous child session.
  useEffect(() => {
    setPlayrules([]); setRuleEvents([]); setRuleUnread(0); setRulesError(''); setRulesLoading(true)
    if (!isChild || !authChild) return
    let cancelled = false, busy = false
    const refresh = async () => {
      if (busy || document.visibilityState === 'hidden') return
      busy = true
      try {
        const [rulesResult, inboxResult, repairResult, redemptionsResult] = await Promise.allSettled([playrulesApi.list(), playrulesApi.inbox(), playrulesApi.activeRepair(authChild.id), rewardsApi.listRedeemed()])
        if (!cancelled && redemptionsResult.status === 'fulfilled') setRedemptions(redemptionsResult.value.redemptions || [])
        if (cancelled) return
        const errors = []
        if (rulesResult.status === 'fulfilled') {
          setPlayrules(rulesResult.value.playrules || [])
        } else errors.push('Die Regeln konnten nicht geladen werden.')
        if (inboxResult.status === 'fulfilled' && inboxResult.value.child) {
          const inbox = inboxResult.value
          setRuleEvents(inbox.events || []); setRuleUnread(inbox.unread || 0)
          setChildren(prev => prev.map(c => c.id === inbox.child.id ? normalizeChild({ ...c, ...inbox.child }) : c))
          setStatsCache({})
        } else errors.push('Die Mitteilungen sind gerade nicht verfügbar. Deine Regeln kannst du trotzdem ansehen.')
        if (repairResult.status === 'fulfilled') setActiveRepair(repairResult.value.repair || null)
        else errors.push('Die Wiedergutmachung konnte nicht aktualisiert werden.')
        setRulesError(errors.join(' '))
      } catch {
        if (!cancelled) setRulesError('Die Regeln und Mitteilungen konnten nicht aktualisiert werden. Wir versuchen es gleich erneut.')
      } finally {
        busy = false
        if (!cancelled) setRulesLoading(false)
      }
    }
    refreshRulesRef.current = refresh
    refresh()
    const timer = setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => { cancelled = true; refreshRulesRef.current = null; clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh) }
  }, [isChild, authChild])

  const acknowledgeRuleEvent = useCallback(async (id) => {
    await playrulesApi.markRead(id)
    const inbox = await playrulesApi.inbox()
    setRuleEvents(inbox.events || []); setRuleUnread(inbox.unread || 0)
  }, [])

  const acknowledgeRuleEvents = useCallback(async (ids) => {
    if (!ids.length) return
    await Promise.allSettled(ids.map(id => playrulesApi.markRead(id)))
    const inbox = await playrulesApi.inbox()
    setRuleEvents(inbox.events || []); setRuleUnread(inbox.unread || 0)
  }, [])

  // Load all data when parent logs in
  useEffect(() => {
    if (isChild) return // handled by child effect below
    if (!user) {
      setChildren([]); setDuties([]); setRewards([])
      setPendingApprovals([]); setActivityLog([]); setRedemptions([])
      setTodayTasksMap({}); setIsParentAuth(false); setLoading(false)
      setPlayrules([]); setPendingRepairs([])
      return
    }
    setLoading(true)
    Promise.all([
      childrenApi.list(),
      dutiesApi.list(),
      rewardsApi.list(),
      tasksApi.getPending(),
      activityApi.getLog(),
      rewardsApi.listRedeemed(),
      playrulesApi.list(),
      playrulesApi.pendingRepairs(),
    ]).then(([c, d, r, p, a, rd, pr, reps]) => {
      setChildren((c.children || []).map(normalizeChild))
      setDuties(d.duties || [])
      setRewards(r.rewards || [])
      setPendingApprovals(p.pending || [])
      setActivityLog(a.log || [])
      setRedemptions(rd.redemptions || [])
      setPlayrules(pr.playrules || [])
      setPendingRepairs(reps.pending || [])
    }).catch(console.error)
      .finally(() => setLoading(false))
  }, [user, isChild])

  // Load limited data when child logs in
  useEffect(() => {
    if (!isChild || !authChild) return
    setLoading(true)
    setChildren([normalizeChild(authChild)])
    Promise.all([
      rewardsApi.list(),
      playrulesApi.activeRepair(authChild.id),
    ]).then(([r, rep]) => {
      setRewards(r.rewards || [])
      setActiveRepair(rep.repair || null)
    }).catch(console.error)
      .finally(() => setLoading(false))
  }, [isChild, authChild])

  // ============================================
  // CHILD MANAGEMENT
  // ============================================

  const getChild = useCallback((childId) => {
    return children.find(c => c.id == childId)
  }, [children])

  const refreshChildren = useCallback(async () => {
    const { children: updated } = await childrenApi.list()
    setChildren((updated || []).map(normalizeChild))
  }, [])

  // A kid changing their own avatar — `refreshChildren` above (GET /children)
  // is parent-only and 403s for a child token, and in a child session
  // `children` is a single-item array seeded once from the login response
  // (see the child effect above), never re-fetched. So this patches that one
  // child's row in place from the update response instead of refetching.
  const updateOwnAvatar = useCallback(async (childId, avatar) => {
    const { child: updated } = await childrenApi.updateAvatar(childId, avatar)
    setChildren(prev => prev.map(c => String(c.id) === String(childId) ? normalizeChild({ ...c, ...updated }) : c))
    return updated
  }, [])

  // ============================================
  // DUTY MANAGEMENT
  // ============================================

  const addDuty = useCallback(async (duty) => {
    const { duty: newDuty } = await dutiesApi.create(duty)
    setDuties(prev => [...prev, newDuty])
    setTodayTasksMap({}) // clear cache so tasks refresh with new duty
    return newDuty
  }, [])

  const updateDuty = useCallback(async (dutyId, updates) => {
    const { duty: updated } = await dutiesApi.update(dutyId, updates)
    setDuties(prev => prev.map(d => d.id === dutyId ? updated : d))
  }, [])

  const removeDuty = useCallback(async (dutyId) => {
    await dutiesApi.remove(dutyId)
    setDuties(prev => prev.filter(d => d.id !== dutyId))
    setTodayTasksMap({}) // clear cache so removed duty disappears
  }, [])

  // ============================================
  // REWARD MANAGEMENT
  // ============================================

  const addReward = useCallback(async (reward) => {
    const { reward: newReward } = await rewardsApi.create(reward)
    setRewards(prev => [...prev, newReward])
    return newReward
  }, [])

  const updateReward = useCallback(async (rewardId, updates) => {
    const { reward: updated } = await rewardsApi.update(rewardId, updates)
    setRewards(prev => prev.map(r => r.id === rewardId ? updated : r))
  }, [])

  const removeReward = useCallback(async (rewardId) => {
    await rewardsApi.remove(rewardId)
    setRewards(prev => prev.filter(r => r.id !== rewardId))
  }, [])

  // ============================================
  // TASK ASSIGNMENT & COMPLETION
  // ============================================

  const assignDailyTasks = useCallback(async (childId) => {
    if (todayTasksMap[childId]) return todayTasksMap[childId]
    try {
      const { tasks } = await tasksApi.getToday(childId)
      setTodayTasksMap(prev => ({ ...prev, [childId]: tasks || [] }))
      return tasks || []
    } catch (err) {
      console.error(err)
      return []
    }
  }, [todayTasksMap])

  const getTodayTasks = useCallback((childId) => {
    return todayTasksMap[childId] || []
  }, [todayTasksMap])

  const resetTasks = useCallback(async (childId) => {
    const { tasks } = await tasksApi.resetToday(childId)
    setTodayTasksMap(prev => ({ ...prev, [childId]: tasks || [] }))
  }, [])

  // Kid marks a task (Quest Card) done — second arg is the task's DB id.
  // A card with approval_required = false auto-approves server-side (spec
  // §11.7): the response carries the awarded coins/hearts immediately.
  const markTaskDone = useCallback(async (childId, taskId) => {
    const setStatus = (status) => setTodayTasksMap(prev => ({
      ...prev,
      [childId]: (prev[childId] || []).map(t => t.id === taskId ? { ...t, status } : t),
    }))
    // Optimistic: flip to "submitted" immediately, roll back if the call fails (§2.2).
    setStatus('done')
    try {
      const res = await tasksApi.markDone(taskId)
      if (res.autoApproved) {
        setStatus('approved')
        setChildren(prev => prev.map(c => c.id == childId
          ? { ...c, coins: res.newCoins, totalEarned: res.totalEarned, hearts: res.newHearts }
          : c))
        activityApi.getLog().then(({ log }) => setActivityLog(log || [])).catch(() => {})
      } else if (!isChild) {
        tasksApi.getPending().then(({ pending }) => setPendingApprovals(pending || []))
      }
      return res
    } catch (e) {
      setStatus('pending')
      throw e
    }
  }, [isChild])

  // Parent approves a task
  const approveTask = useCallback(async (taskId) => {
    const { newCoins, totalEarned, newHearts } = await tasksApi.approve(taskId)
    const approval = pendingApprovals.find(a => a.id === taskId)
    if (approval) {
      setChildren(prev => prev.map(c =>
        c.id === approval.child_id
          ? { ...c, coins: newCoins, totalEarned, hearts: newHearts }
          : c
      ))
      setTodayTasksMap(prev => {
        const tasks = prev[approval.child_id] || []
        return {
          ...prev,
          [approval.child_id]: tasks.map(t =>
            t.id === taskId ? { ...t, status: 'approved' } : t
          ),
        }
      })
    }
    setPendingApprovals(prev => prev.filter(a => a.id !== taskId))
    activityApi.getLog().then(({ log }) => setActivityLog(log || []))
  }, [pendingApprovals])

  // Parent rejects a task (optional reason stored in the activity log)
  const rejectTask = useCallback(async (taskId, reason) => {
    await tasksApi.reject(taskId, reason)
    const approval = pendingApprovals.find(a => a.id === taskId)
    if (approval) {
      setTodayTasksMap(prev => {
        const tasks = prev[approval.child_id] || []
        return {
          ...prev,
          [approval.child_id]: tasks.map(t =>
            t.id === taskId ? { ...t, status: 'pending', completed_at: null } : t
          ),
        }
      })
    }
    setPendingApprovals(prev => prev.filter(a => a.id !== taskId))
  }, [pendingApprovals])

  // ============================================
  // COIN ADJUSTMENTS
  // ============================================

  const adjustCoins = useCallback(async (childId, amount, reason) => {
    const { newCoins, totalEarned } = await coinsApi.adjust(childId, amount, reason)
    setChildren(prev => prev.map(c =>
      c.id == childId ? { ...c, coins: newCoins, totalEarned } : c
    ))
    activityApi.getLog().then(({ log }) => setActivityLog(log || []))
  }, [])

  const setCoins = useCallback(async (childId, value, reason) => {
    const { newCoins, totalEarned } = await coinsApi.set(childId, value, reason)
    setChildren(prev => prev.map(c =>
      c.id == childId ? { ...c, coins: newCoins, totalEarned } : c
    ))
    activityApi.getLog().then(({ log }) => setActivityLog(log || []))
  }, [])

  // ============================================
  // PLAYCARD USE (formerly "redeem") — unlocks by cumulative stars earned,
  // doesn't spend the child's coin balance (spec §13-16). Returns the new
  // redemption's status so the shop can show "Activated!" vs "Waiting for Parent".
  // ============================================

  const redeemReward = useCallback(async (childId, rewardId) => {
    try {
      const { status } = await rewardsApi.redeem(rewardId, childId)
      const { redemptions: rd } = await rewardsApi.listRedeemed()
      setRedemptions(rd || [])
      return status || 'used'
    } catch {
      return null
    }
  }, [])

  const approvePlaycardUse = useCallback(async (redemptionId) => {
    await rewardsApi.approveUse(redemptionId)
    const { redemptions: rd } = await rewardsApi.listRedeemed()
    setRedemptions(rd || [])
    activityApi.getLog().then(({ log }) => setActivityLog(log || []))
  }, [])

  const denyPlaycardUse = useCallback(async (redemptionId) => {
    await rewardsApi.denyUse(redemptionId)
    const { redemptions: rd } = await rewardsApi.listRedeemed()
    setRedemptions(rd || [])
  }, [])

  // The child confirms they got an approved reward — this is where the coins are spent.
  const confirmReward = useCallback(async (redemptionId, childId) => {
    const { newCoins } = await rewardsApi.receive(redemptionId)
    setChildren(prev => prev.map(c => c.id == childId ? { ...c, coins: newCoins } : c))
    const { redemptions: rd } = await rewardsApi.listRedeemed()
    setRedemptions(rd || [])
  }, [])

  const pendingPlaycardUses = useMemo(
    () => redemptions.filter(r => r.status === 'waiting'),
    [redemptions]
  )

  // ============================================
  // PLAYRULES & MAKE IT RIGHT (spec §17-22)
  // ============================================

  const addPlayrule = useCallback(async (rule) => {
    const { playrule } = await playrulesApi.create(rule)
    setPlayrules(prev => [...prev, playrule])
    return playrule
  }, [])

  const updatePlayrule = useCallback(async (id, updates) => {
    const { playrule } = await playrulesApi.update(id, updates)
    setPlayrules(prev => prev.map(r => r.id === id ? playrule : r))
  }, [])

  const removePlayrule = useCallback(async (id) => {
    await playrulesApi.remove(id)
    setPlayrules(prev => prev.filter(r => r.id !== id))
  }, [])

  // Parent applies a rule to a child right now (positive = recognition,
  // negative + Make It Right = opens a repair the child can respond to).
  const applyPlayrule = useCallback(async (ruleId, childId) => {
    const { newCoins, newHearts, totalEarned, repair } = await playrulesApi.apply(ruleId, childId)
    setChildren(prev => prev.map(c => c.id == childId ? { ...c, coins: newCoins, hearts: newHearts, totalEarned } : c))
    setStatsCache({})
    activityApi.getLog().then(({ log }) => setActivityLog(log || []))
    return repair
  }, [])

  // Child picks how they'll make it right — moves the repair to the parent's queue.
  const chooseRepair = useCallback(async (repairId, label) => {
    await playrulesApi.chooseRepair(repairId, label)
    setActiveRepair(prev => prev && prev.id === repairId ? { ...prev, status: 'waiting', chosen_label: label } : prev)
  }, [])

  // Parent approves the repair — awards partial recovery.
  const approveRepair = useCallback(async (repairId) => {
    const { newCoins } = await playrulesApi.approveRepair(repairId)
    const repair = pendingRepairs.find(r => r.id === repairId)
    if (repair) setChildren(prev => prev.map(c => c.id === repair.child_id ? { ...c, coins: newCoins } : c))
    setPendingRepairs(prev => prev.filter(r => r.id !== repairId))
    activityApi.getLog().then(({ log }) => setActivityLog(log || []))
  }, [pendingRepairs])

  const denyRepair = useCallback(async (repairId) => {
    await playrulesApi.denyRepair(repairId)
    setPendingRepairs(prev => prev.filter(r => r.id !== repairId))
  }, [])

  // Child re-checks their own repair state (e.g. after a parent resolves it
  // in another session — there's no live push for this, so the world shell
  // refetches on a few natural moments: mount, and after choosing a repair).
  const refreshActiveRepair = useCallback(async () => {
    if (!isChild || !authChild) return
    const { repair } = await playrulesApi.activeRepair(authChild.id)
    setActiveRepair(repair || null)
  }, [isChild, authChild])

  // Coins earned (not lifetime total_earned, not spendable balance), bucketed
  // by week or month — powers the Karte's monthly journey and the parent
  // dashboard's weekly/monthly trend. Cached per child+unit+limit combo so
  // repeated calls (e.g. re-entering the map) don't re-fetch.
  const getEarnedStats = useCallback(async (childId, { unit = 'month', limit = 6 } = {}) => {
    const key = `${childId}:${unit}:${limit}`
    if (statsCache[key]) return statsCache[key]
    const data = await statsApi.getEarned(childId, { unit, limit })
    setStatsCache(prev => ({ ...prev, [key]: data }))
    return data
  }, [statsCache])

  // ============================================
  // PARENT AUTH (PIN-based, local to session)
  // ============================================

  // Verified server-side — the PIN value never reaches the client. Returns
  // { valid, retryAfter } so the gate can show a rate-limit countdown.
  const verifyPin = useCallback(async (pin) => {
    try {
      const { valid, retryAfter } = await authApi.verifyPin(pin)
      if (valid) setIsParentAuth(true)
      return { valid: !!valid, retryAfter: retryAfter || 0 }
    } catch (e) {
      if (e.status === 429) return { valid: false, retryAfter: e.data?.retryAfter || 30 }
      return { valid: false, retryAfter: 0 }
    }
  }, [])

  // Mark the parent gate unlocked after a successful first-run PIN setup
  // (the PIN was just created, so no separate verify round-trip is needed).
  const unlockParent = useCallback(() => setIsParentAuth(true), [])

  const logout = useCallback(() => {
    setIsParentAuth(false)
  }, [])

  const setParentPin = useCallback(async () => {}, [])

  // A parent removing a mistaken/duplicate line from the activity log. Only
  // trims the log itself — doesn't touch coins/hearts/total_earned, those
  // were already applied when the original action happened.
  const deleteActivityEntry = useCallback(async (id) => {
    await activityApi.deleteEntry(id)
    setActivityLog(prev => prev.filter(e => e.id !== id))
  }, [])

  // Streaks per child — consecutive days (incl. today, or yesterday if today
  // empty) with at least one `task_approved` activity. Computed from the log.
  const streaks = useMemo(() => {
    const daysByChild = {}
    for (const entry of activityLog) {
      if (entry.type !== 'task_approved') continue
      const cid = entry.child_name
      const d = new Date(entry.created_at).toISOString().slice(0, 10)
      if (!daysByChild[cid]) daysByChild[cid] = new Set()
      daysByChild[cid].add(d)
    }
    const result = {}
    for (const c of children) {
      const set = daysByChild[c.name]
      if (!set || set.size === 0) { result[c.id] = 0; continue }
      const today = new Date()
      const cursor = new Date(today)
      // If today has no approval yet, start counting from yesterday.
      if (!set.has(cursor.toISOString().slice(0, 10))) cursor.setDate(cursor.getDate() - 1)
      let n = 0
      while (n < 366 && set.has(cursor.toISOString().slice(0, 10))) {
        n++
        cursor.setDate(cursor.getDate() - 1)
      }
      result[c.id] = n
    }
    return result
  }, [activityLog, children])

  // ============================================
  // CONTEXT VALUE
  // ============================================

  const value = useMemo(() => ({
    ruleEvents, ruleUnread, rulesError, rulesLoading, acknowledgeRuleEvent, acknowledgeRuleEvents, refreshPlayrules,
    children,
    duties,
    rewards,
    pendingApprovals,
    activityLog,
    deleteActivityEntry,
    redemptions,
    isParentAuth,
    loading,

    getChild,
    refreshChildren,

    addDuty,
    updateDuty,
    removeDuty,

    addReward,
    updateReward,
    removeReward,

    assignDailyTasks,
    getTodayTasks,
    resetTasks,
    markTaskDone,
    approveTask,
    rejectTask,

    adjustCoins,
    setCoins,
    redeemReward,
    pendingPlaycardUses,
    approvePlaycardUse,
    denyPlaycardUse, confirmReward,

    playrules,
    addPlayrule,
    updatePlayrule,
    removePlayrule,
    applyPlayrule,
    pendingRepairs,
    activeRepair,
    chooseRepair,
    approveRepair,
    denyRepair,
    refreshActiveRepair,
    getEarnedStats,
    updateOwnAvatar,

    streaks,

    verifyPin,
    unlockParent,
    logout,
    setParentPin,
  }), [
    ruleEvents, ruleUnread, rulesError, rulesLoading, acknowledgeRuleEvent, acknowledgeRuleEvents, refreshPlayrules,
    children, duties, rewards, pendingApprovals, activityLog, deleteActivityEntry, redemptions, streaks,
    isParentAuth, loading, user,
    getChild, refreshChildren,
    addDuty, updateDuty, removeDuty,
    addReward, updateReward, removeReward,
    assignDailyTasks, getTodayTasks, resetTasks, markTaskDone, approveTask, rejectTask,
    adjustCoins, setCoins, redeemReward, pendingPlaycardUses, approvePlaycardUse, denyPlaycardUse, confirmReward,
    playrules, addPlayrule, updatePlayrule, removePlayrule, applyPlayrule,
    pendingRepairs, activeRepair, chooseRepair, approveRepair, denyRepair, refreshActiveRepair,
    getEarnedStats, updateOwnAvatar,
    verifyPin, unlockParent, logout, setParentPin,
  ])

  return (
    <AppContext.Provider value={value}>
      {reactChildren}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
