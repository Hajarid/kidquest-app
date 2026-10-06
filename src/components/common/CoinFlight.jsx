import React, { createContext, useContext, useCallback, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CurrencyIcon } from './Currency'

// Coin-flight ceremony (LANTERN §8 signature moment). A provider renders a
// fixed overlay; any screen calls fly({x, y, currency}) to launch a few coins
// that arc from the tap point up toward the wallet in the top inline-end
// corner. Transform/opacity only; skipped entirely under reduced-motion.
const CoinFlightContext = createContext(() => {})

export function useCoinFlight() {
  return useContext(CoinFlightContext)
}

let _id = 0

export function CoinFlightProvider({ children }) {
  const reduce = useReducedMotion()
  const [bursts, setBursts] = useState([])
  const cleanup = useRef({})

  const fly = useCallback(({ x, y, currency = 'coin', count = 5 } = {}) => {
    if (reduce) return
    // Target: top inline-end corner (where the wallet sits). RTL-aware.
    const rtl = document.documentElement.dir === 'rtl'
    const targetX = rtl ? 40 : window.innerWidth - 40
    const targetY = 40
    const id = ++_id
    const coins = Array.from({ length: count }, (_, i) => ({ i, currency }))
    setBursts(prev => [...prev, { id, x, y, targetX, targetY, coins }])
    cleanup.current[id] = setTimeout(() => {
      setBursts(prev => prev.filter(b => b.id !== id))
      delete cleanup.current[id]
    }, 900)
  }, [reduce])

  return (
    <CoinFlightContext.Provider value={fly}>
      {children}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 2000 }} aria-hidden="true">
        <AnimatePresence>
          {bursts.map(burst => burst.coins.map(({ i, currency }) => (
            <motion.span
              key={`${burst.id}-${i}`}
              initial={{ x: burst.x, y: burst.y, scale: 0.6, opacity: 0 }}
              animate={{
                x: [burst.x, burst.x + (burst.targetX - burst.x) * 0.5, burst.targetX],
                y: [burst.y, burst.y - 90, burst.targetY],
                scale: [0.6, 1, 0.7],
                opacity: [0, 1, 0],
              }}
              transition={{ duration: 0.6, delay: i * 0.06, ease: 'easeInOut' }}
              style={{ position: 'absolute', top: 0, left: 0 }}
            >
              <CurrencyIcon currency={currency} size={26} />
            </motion.span>
          )))}
        </AnimatePresence>
      </div>
    </CoinFlightContext.Provider>
  )
}
