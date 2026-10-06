import React from 'react'
import { motion, useMotionValue, useReducedMotion, animate as fmAnimate } from 'framer-motion'
import { Shield, Zap, Heart, ChevronLeft, ChevronRight } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { useThemeMode } from '../../context/ThemeModeContext'
import { useCoinFlight } from '../common/CoinFlight'
import { CurrencyIcon } from '../common/Currency'
import DutyIcon from '../common/DutyIcon'
import WaxSeal from '../common/WaxSeal'
import { getQuestCardArt } from '../../data/questCardArt'
import { sfx } from '../../lib/sound'
import styles from './QuestDeck.module.css'

const CAT_LABEL_KEY = { essential: 'quest.catEssential', powerup: 'quest.catPowerup', kindness: 'quest.catKindness' }
const CAT_ICON = { essential: Shield, powerup: Zap, kindness: Heart }
const CATEGORY_LEGEND = ['essential', 'powerup', 'kindness']
const CATEGORY_ORDER = { essential: 0, powerup: 1, kindness: 2 }

// Resting transform per stack depth (0 = front, drawn on top). All three
// cards are the same size — only tucked slightly UPWARD behind the front
// one — never downward: titles/categories live at the top of a card, so an
// upward peek only ever exposes blank card edge (padding, before any text
// starts). The offset alone (no scale-down) is what exposes two distinct
// back-card edges.
const DEPTH_SCALE = [1, 1, 1]
const DEPTH_Y = [0, -13, -25]   // ~13px/~12px of each back card peeks out (spec: 10-14px)

const COMMIT_DISTANCE = 100    // px drag to commit a swipe
const COMMIT_VELOCITY = 500    // px/s flick to commit even under the distance threshold
const PROMOTE_DISTANCE = 100   // px of drag over which the back cards fully promote forward
const MAX_ROTATE = 4           // degrees at/beyond PROMOTE_DISTANCE — subtle, not a Tinder tilt
const COMMIT_DURATION = 0.22   // fixed, so it can't feel slow waiting for a spring to settle
const COMMIT_EASE = [0.22, 0.7, 0.2, 1]
const SPRING_BACK = { type: 'spring', stiffness: 620, damping: 32, mass: 0.45 }

// Pending quests first (so the kid always lands on something actionable),
// already-played ones tucked in behind — reachable by swiping forward, or
// backward from the start (cycling wraps around to the end of the stack).
function initialOrder(tasks) {
  const statusRank = tk => (tk.status === 'pending' ? 0 : 1)
  return tasks
    .slice()
    .sort((a, b) => statusRank(a) - statusRank(b)
      || CATEGORY_ORDER[a.quest_category || 'essential'] - CATEGORY_ORDER[b.quest_category || 'essential'])
    .map(tk => tk.id)
}

// The Quest Deck (spec §6-11) — the hero interaction for taking on a quest.
// A physical card stack: drag the front card left/right to browse; it
// follows the pointer with a soft tilt, the cards behind promote forward
// continuously as it moves, and on release it doesn't fly off into the void
// — it visibly shrinks and tucks in behind the stack while the promoted
// cards settle into front/second, all three animating together. Completing
// a quest is a separate "Geschafft!" button below the deck, entirely
// independent of the drag/swipe interaction.
//
// `tasks` is every quest for today, not just pending ones — a played card
// stays in the stack (dimmed + stamped with the same WaxSeal the list view
// uses for "approved") instead of vanishing, and the deck auto-advances to
// the next pending card once one is turned in.
export default function QuestDeck({ tasks, childId, currency = 'coin' }) {
  const { markTaskDone } = useApp()
  const { t } = useLang()
  const { mode } = useThemeMode()
  const fly = useCoinFlight()
  const reduceMotion = useReducedMotion()
  const cardRef = React.useRef(null)

  const byId = React.useMemo(() => Object.fromEntries(tasks.map(tk => [tk.id, tk])), [tasks])
  const [order, setOrder] = React.useState(() => initialOrder(tasks))
  const [busy, setBusy] = React.useState(false)        // "Geschafft!" in flight
  const [celebrate, setCelebrate] = React.useState(false) // brief post-completion glow/sparkle
  const [swiping, setSwiping] = React.useState(false)   // a commit animation in flight
  const [frontZ, setFrontZ] = React.useState(30)        // drops below the stack the instant a swipe commits

  // Reconcile local browse order against the live task set without
  // reshuffling cards the kid is already mid-browsing — only ever appends
  // genuinely new ids (a parent adding a duty mid-day); a status change on
  // an existing id doesn't touch its position.
  React.useEffect(() => {
    setOrder(prev => {
      const kept = prev.filter(id => byId[id])
      const added = tasks.map(tk => tk.id).filter(id => !kept.includes(id))
      return added.length || kept.length !== prev.length ? [...kept, ...added] : prev
    })
  }, [tasks, byId])

  const stack = order.map(id => byId[id]).filter(Boolean).slice(0, 3)

  // Per STACK SLOT, not per task — the front slot is driven live by the
  // drag; the second/third slots promote toward it. On commit, all three
  // are explicitly animated to their new roles at once (the front slot
  // shrinking down to the third slot's resting look — "goes to the back",
  // visibly, instead of flying off screen), then the moment they land the
  // task order actually rotates and every slot resets to a clean baseline
  // — which is already exactly where the commit animation left it, so
  // there's no jump.
  const frontX = useMotionValue(0)
  const frontY = useMotionValue(0)
  const frontScale = useMotionValue(1)
  const frontRotate = useMotionValue(0)
  const secondScale = useMotionValue(DEPTH_SCALE[1])
  const secondY = useMotionValue(DEPTH_Y[1])
  const thirdScale = useMotionValue(DEPTH_SCALE[2])
  const thirdY = useMotionValue(DEPTH_Y[2])

  function resetSlots() {
    frontX.set(0); frontY.set(0); frontScale.set(1); frontRotate.set(0)
    secondScale.set(DEPTH_SCALE[1]); secondY.set(DEPTH_Y[1])
    thirdScale.set(DEPTH_SCALE[2]); thirdY.set(DEPTH_Y[2])
    setFrontZ(30)
  }

  // Live drag: only the front card follows the pointer (x/rotate). The two
  // cards behind stay put at their resting height the whole time a finger is
  // moving — animating their position in lockstep with raw pointer deltas
  // read as jittery, not "promoting forward". They only actually move once,
  // as a deliberate settle animation, when the swipe commits (see commit()).
  function handleDrag(_e, info) {
    if (reduceMotion) return
    const v = info.offset.x
    frontRotate.set(Math.max(-MAX_ROTATE, Math.min(MAX_ROTATE, (-v / PROMOTE_DISTANCE) * MAX_ROTATE)))
  }

  function springBack() {
    const t = reduceMotion ? { type: 'tween', duration: 0.12, ease: 'easeOut' } : SPRING_BACK
    fmAnimate(frontX, 0, t)
    fmAnimate(frontRotate, 0, t)
  }

  // Browsing only — never completes, deletes, rejects or dismisses a quest.
  // Used by drag release, arrow keys, and the auto-advance after a quest is
  // turned in, so all three share the exact same physical animation: the
  // front card visibly recedes into the third-card look (shrinks, tucks
  // upward, drops behind) while the two promoted cards settle forward, all
  // in one fixed-duration beat — then the task order rotates underneath it.
  function commit(dir) {
    if (swiping || stack.length < 2) { springBack(); return }
    setSwiping(true)
    sfx('flick')
    const dur = reduceMotion ? 0.12 : COMMIT_DURATION
    const opts = { duration: dur, ease: COMMIT_EASE }
    setFrontZ(5)
    fmAnimate(frontX, 0, opts)
    fmAnimate(frontRotate, 0, opts)
    fmAnimate(frontY, DEPTH_Y[2], opts)
    fmAnimate(frontScale, DEPTH_SCALE[2], opts)
    fmAnimate(secondScale, DEPTH_SCALE[0], opts)
    fmAnimate(thirdScale, DEPTH_SCALE[1], opts)
    fmAnimate(thirdY, DEPTH_Y[1], opts)
    fmAnimate(secondY, DEPTH_Y[0], opts).then(() => {
      setOrder(prev => {
        const next = [...prev]
        if (dir === 'next') next.push(next.shift())
        else next.unshift(next.pop())
        return next
      })
      resetSlots()
      setSwiping(false)
    })
  }

  function handleDragEnd(_e, info) {
    const committed = Math.abs(info.offset.x) > COMMIT_DISTANCE || Math.abs(info.velocity.x) > COMMIT_VELOCITY
    if (committed && stack.length > 1) commit(info.offset.x < 0 ? 'next' : 'prev')
    else springBack()
  }

  const front = stack[0]
  if (!front) return null

  async function handleDone(task) {
    if (busy || task.status !== 'pending') return
    setBusy(true)
    const rect = cardRef.current?.getBoundingClientRect()
    if (rect) {
      fly({
        x: rect.left + rect.width / 2, y: rect.top + rect.height / 2,
        currency, count: Math.min(6, Math.max(3, Math.round((task.coins || 3) / 5))),
      })
    }
    sfx('success')
    try {
      await markTaskDone(childId, task.id)
      sfx('coin')
      // Brief pause so the kid sees the card get stamped in place before the
      // deck swipes on to the next one — then it stays in the stack, dimmed.
      // busy resets here too: the just-completed card stays disabled on its
      // own merits (!frontPending), so it's safe to re-enable the button for
      // whichever card ends up in front next. `celebrate` rides the same
      // window — a one-shot glow/sparkle, not a permanent button state.
      setCelebrate(true)
      setTimeout(() => { commit('next'); setBusy(false); setCelebrate(false) }, 500)
    } catch {
      sfx('negative')
      setBusy(false)
    }
  }

  const catKey = CAT_LABEL_KEY[front.quest_category] || CAT_LABEL_KEY.essential
  const activeCategory = front.quest_category || 'essential'
  const frontPending = front.status === 'pending'
  const doneBtnLabel = frontPending ? t('quest.imDone')
    : front.status === 'approved' ? t('tasks.complete')
    : t('tasks.waiting')

  return (
    <div className={styles.stage}>
      <div className={styles.categoryLegend}>
        {CATEGORY_LEGEND.map(cat => {
          const CatIcon = CAT_ICON[cat]
          return (
            <span key={cat} data-cat={cat}
              className={`${styles.categoryChip} ${cat === activeCategory ? styles.categoryChipActive : ''}`}>
              <CatIcon className={styles.categoryIcon} aria-hidden="true" />
              {t(CAT_LABEL_KEY[cat])}
            </span>
          )
        })}
      </div>

      <div className={styles.deckRow}>
      <button type="button" className={styles.navArrow} aria-label={t('quest.prevCard')}
        disabled={swiping || stack.length < 2} onClick={() => commit('prev')}>
        <ChevronLeft />
      </button>

      <div className={styles.deckBox}>
      {stack.map((tk, depth) => {
        const isFront = depth === 0
        const art = isFront ? getQuestCardArt(tk.name) : null
        const done = tk.status !== 'pending'
        const slotStyle = isFront
          ? { x: frontX, y: frontY, scale: frontScale, rotate: frontRotate, zIndex: frontZ }
          : depth === 1
            ? { scale: secondScale, y: secondY, zIndex: 20 }
            : { scale: thirdScale, y: thirdY, zIndex: 10 }

        return (
          <motion.div
            key={tk.id}
            ref={isFront ? cardRef : undefined}
            className={`${styles.card} ${isFront && art ? styles.artCard : ''} ${!isFront ? styles.peek : ''}`}
            data-category={tk.quest_category}
            drag={isFront && !swiping && stack.length > 1 ? 'x' : false}
            dragElastic={0.5}
            dragMomentum={false}
            dragConstraints={{ left: 0, right: 0 }}
            onDrag={isFront ? handleDrag : undefined}
            onDragEnd={isFront ? handleDragEnd : undefined}
            tabIndex={isFront && stack.length > 1 ? 0 : -1}
            onKeyDown={isFront ? (e) => {
              if (e.key === 'ArrowRight') { e.preventDefault(); commit('next') }
              if (e.key === 'ArrowLeft') { e.preventDefault(); commit('prev') }
            } : undefined}
            aria-label={isFront ? tk.name : undefined}
            aria-hidden={isFront ? undefined : 'true'}
            style={slotStyle}
          >
            {isFront ? (
              <div className={`${styles.face} ${!frontPending ? styles.faceDone : ''} ${
                !frontPending ? (front.status === 'approved' ? styles.faceApproved : styles.faceWaiting) : ''
              }`}>
                {art ? (
                  // The illustrated card already carries its own title,
                  // category pill and description baked into the art — our
                  // own text wrapper on top of it just duplicated
                  // everything ("weird frame"). Let the art be the whole
                  // card.
                  <img src={art} alt={tk.name} className={styles.artFull} width={500} height={731} loading="eager" decoding="async" />
                ) : (
                  <>
                    <span className={styles.catPill}>{t(catKey)}</span>
                    <div className={styles.art}>
                      <DutyIcon glyph={tk.icon} size={76} />
                    </div>
                    <h3 className={`${styles.title} font-display`}>{tk.name}</h3>
                    <span className={styles.reward}><CurrencyIcon currency={currency} size={21} category={tk.quest_category} />×{tk.coins}</span>
                  </>
                )}

                {/* Played, in place — dimmed via .faceDone above, stamped
                    here. Same WaxSeal the list view uses for "approved"
                    (green = done); a card only waiting on a parent gets a
                    waiting badge instead, so the two states stay visually
                    distinct here too. */}
                {!frontPending && (
                  <div className={styles.doneOverlay} aria-hidden="true">
                    {front.status === 'approved'
                      ? <WaxSeal size={88} stamp />
                      : <span className={styles.waitingBadge}>⏳ {t('tasks.waiting')}</span>}
                  </div>
                )}
              </div>
            ) : (
              // Deliberately blank — no title, no art, no icon. Titles and
              // categories live at the top of a card, so any content here
              // would leak through the peek no matter how it's cropped.
              // Just enough of a card-shaped edge to read as "more quests
              // behind this one".
              <div className={`${styles.peekFace} ${done ? styles.peekDone : ''}`} data-category={tk.quest_category} data-status={tk.status} data-depth={depth} />
            )}
          </motion.div>
        )
      })}
      </div>

      <button type="button" className={styles.navArrow} aria-label={t('quest.nextCard')}
        disabled={swiping || stack.length < 2} onClick={() => commit('next')}>
        <ChevronRight />
      </button>
      </div>

      <button type="button"
        className={`${styles.doneBtn} ${mode === 'dark' ? styles.doneBtnDark : 'btn-glass'} ${celebrate ? styles.doneBtnCelebrate : ''}`}
        disabled={busy || !frontPending} onClick={() => handleDone(front)}>
        {celebrate && <span aria-hidden="true">✨ </span>}{doneBtnLabel}
      </button>
    </div>
  )
}
