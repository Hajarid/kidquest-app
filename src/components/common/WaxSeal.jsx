import React from 'react'
import checkmarkImg from '../../assets/badges/checkmark.png'

// LANTERN signature component (§7). ONE seal, two uses: a kid stamps it when a
// quest is completed, and the parent's approval stamps the SAME seal — one
// physical gesture binding both sides of the app. Green = approved/done.
// `stamp` plays the stamp-in pop (disabled under reduced-motion via the class).
export default function WaxSeal({ size = 40, className = '', stamp = false, title }) {
  return (
    <img
      src={checkmarkImg} alt={title || ''} width={size} height={size}
      className={`${stamp ? 'wax-stamp' : ''} ${className}`}
      role={title ? 'img' : undefined} aria-hidden={title ? undefined : 'true'}
      style={{ objectFit: 'contain' }}
    />
  )
}
