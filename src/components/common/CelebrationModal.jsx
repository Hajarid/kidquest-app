import React, { useEffect, useRef } from 'react'
import { CONFETTI_COLORS } from '../../data/defaultData'
import Lumo from './Lumo'

export default function CelebrationModal({ show, message, subMessage, theme, onClose }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!show) return

    // Reduced-motion: skip confetti entirely, keep the modal + auto-close so the
    // feedback is never lost (LANTERN §8 perf/a11y).
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      const t = setTimeout(onClose, 3000)
      return () => clearTimeout(t)
    }

    // Simple confetti using canvas
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const particles = []
    const colors = CONFETTI_COLORS[theme] || CONFETTI_COLORS.minecraft
    // Scale down on low-end devices (cheap-Android budget, §8).
    const COUNT = (navigator.hardwareConcurrency || 4) < 4 ? 40 : 80

    for (let i = 0; i < COUNT; i++) {
      particles.push({
        x: canvas.width / 2,
        y: canvas.height / 2,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 0.5) * 15 - 5,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 10,
        life: 1,
      })
    }

    let animFrame
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      let alive = false

      particles.forEach(p => {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.3 // gravity
        p.rotation += p.rotSpeed
        p.life -= 0.008

        if (p.life > 0) {
          alive = true
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate((p.rotation * Math.PI) / 180)
          ctx.globalAlpha = p.life
          ctx.fillStyle = p.color

          if (theme === 'minecraft') {
            // Square confetti for minecraft
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size)
          } else {
            // Star-shaped for palace
            drawStar(ctx, 0, 0, p.size / 2, p.size / 4, 5)
            ctx.fill()
          }
          ctx.restore()
        }
      })

      if (alive) animFrame = requestAnimationFrame(animate)
    }

    animate()

    const timer = setTimeout(onClose, 3000)

    return () => {
      cancelAnimationFrame(animFrame)
      clearTimeout(timer)
    }
  }, [show, theme, onClose])

  if (!show) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />
      <div className="absolute inset-0 bg-black/30" />
      <div className="celebration-burst" aria-hidden="true" />
      <div className={`relative z-10 text-center p-8 rounded-3xl animate-grow max-w-sm mx-4 ${
        theme === 'minecraft'
          ? 'bg-craft-dark pixel-border'
          : 'palace-card'
      }`}>
        <div className="flex justify-center mb-3 celebrate">
          <Lumo pose="cheer" size={96} />
        </div>
        <h2 className={`font-bold mb-2 ${
          theme === 'minecraft' ? 'font-display text-2xl text-craft-gold' : 'font-palace text-2xl text-palace-ink'
        }`}>
          {message}
        </h2>
        {subMessage && (
          <p className={`text-sm ${
            theme === 'minecraft' ? 'font-display text-white/90' : 'font-quick text-palace-twilight'
          }`}>
            {subMessage}
          </p>
        )}
      </div>
    </div>
  )
}

function drawStar(ctx, cx, cy, outerR, innerR, points) {
  ctx.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = (i * Math.PI) / points - Math.PI / 2
    const x = cx + r * Math.cos(angle)
    const y = cy + r * Math.sin(angle)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}
