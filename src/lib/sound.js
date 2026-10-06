// Sound effects for the Quest Deck — mostly tiny synthesized tones (Web Audio
// API, no files, no licensing/hosting concerns, works offline), plus one real
// recorded sample (the card-drag "flick") where a synthesized tone can't
// match it. Mute state persists per-device in localStorage.
import dragUrl from '../assets/sfx/drag.mp3'

let audioCtx = null
function ctx() {
  const C = window.AudioContext || window.webkitAudioContext
  if (!C) return null
  if (!audioCtx) audioCtx = new C()
  if (audioCtx.state === 'suspended') { try { audioCtx.resume() } catch { /* ignore */ } }
  return audioCtx
}

function tone(freq, t0, dur, type, peak) {
  const ac = ctx(); if (!ac) return
  const osc = ac.createOscillator(); const gain = ac.createGain()
  osc.type = type || 'sine'
  osc.frequency.setValueAtTime(freq, ac.currentTime + t0)
  gain.gain.setValueAtTime(0.0001, ac.currentTime + t0)
  gain.gain.linearRampToValueAtTime(peak || 0.18, ac.currentTime + t0 + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t0 + dur)
  osc.connect(gain); gain.connect(ac.destination)
  osc.start(ac.currentTime + t0); osc.stop(ac.currentTime + t0 + dur + 0.03)
}

// A real recording plays more convincingly than a synthesized noise burst
// for a physical gesture like a card drag. One shared <audio>, cloned per
// play so rapid drags don't cut each other off.
let dragAudio = null
function dragSample() {
  try {
    if (!dragAudio) dragAudio = new Audio(dragUrl)
    const a = dragAudio.cloneNode()
    a.volume = 0.55
    a.play().catch(() => { /* autoplay can be blocked before any user gesture */ })
  } catch { /* ignore */ }
}

function isMuted() {
  try { return localStorage.getItem('kq-sound-muted') === '1' } catch { return false }
}
export function setMuted(muted) {
  try { localStorage.setItem('kq-sound-muted', muted ? '1' : '0') } catch { /* ignore */ }
}
export function toggleMuted() { const m = !isMuted(); setMuted(m); return m }
export { isMuted }

export function sfx(name) {
  if (isMuted()) return
  try {
    // 'tap' fires on nearly every button now, so it has to be the gentlest
    // sound in the set — a soft sine "tick", not the old square-wave buzz
    // (square/sawtooth are harmonic-rich and read as harsh/electronic,
    // especially repeated on every tap across the whole kid view).
    if (name === 'tap') tone(780, 0, 0.045, 'sine', 0.055)
    else if (name === 'flip') { tone(700, 0, 0.06, 'triangle', 0.08); tone(900, 0.05, 0.08, 'triangle', 0.06) }
    else if (name === 'flick') dragSample()
    else if (name === 'success') { tone(523.25, 0, 0.14, 'triangle', 0.16); tone(659.25, 0.1, 0.14, 'triangle', 0.16); tone(783.99, 0.2, 0.24, 'triangle', 0.18) }
    else if (name === 'coin') { tone(880, 0, 0.09, 'triangle', 0.14); tone(1318, 0.07, 0.12, 'triangle', 0.12) }
    else if (name === 'negative') { tone(300, 0, 0.18, 'sawtooth', 0.11); tone(220, 0.13, 0.24, 'sawtooth', 0.11) }
  } catch { /* never let a sound glitch break the UI */ }
}
