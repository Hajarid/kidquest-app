import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { useAuth } from './context/AuthContext'
import { useLang } from './context/LangContext'
import kidquestMark from './assets/brand/kidquest-mark.png'
import Login from './pages/Login'
import ParentDashboard from './pages/ParentDashboard'
import KidWorld from './pages/KidWorld'
import AdminDashboard from './pages/AdminDashboard'
import WaitingApproval from './pages/WaitingApproval'
import Preview from './pages/Preview'
import Landing from './pages/Landing'
import Enroll from './pages/Enroll'
import Legal from './pages/Legal'

// AnimatePresence with mode="wait" was removed: it traps page transitions
// whenever a guard returns null or redirects in an effect (blank page until
// refresh). Pages now mount instantly when the route changes; PageWrapper's
// initial opacity fade gives a soft entrance. body bg is token-driven so the
// brief unmount→mount gap never flashes white or wrong-mode.

function RequireAuth({ children }) {
  const { user, child, loading } = useAuth()
  if (loading) return null
  // Strangers get the public landing page, not a bare login form.
  if (!user && !child) return <Landing />
  return children
}

function RequireParent({ children }) {
  const { user, isChild, loading } = useAuth()
  if (loading) return null
  if (!user || isChild) return <Navigate to="/" replace />
  return children
}


// A parent's own credentials must never open a child's world — only a child's
// own login (separate username/PIN, see AuthContext.childLogin) can. Anyone
// else hitting /kid/:id is bounced to the dashboard they do belong in.
function RequireChild({ children }) {
  const { isChild, child, loading } = useAuth()
  if (loading) return null
  if (!isChild || !child) return <Navigate to="/parent" replace />
  return children
}

// '/' is just a role-based landing redirect now — a kid goes straight to
// their own world, a parent straight to the dashboard. Neither role has a
// picker screen that could open into the other's view.
function RootRedirect() {
  const { child, isChild } = useAuth()
  if (isChild && child) return <Navigate to={`/kid/${child.id}`} replace />
  return <Navigate to="/parent" replace />
}

// Sends an already-authed user away from /login — a parent straight to the
// dashboard, a kid to '/' (RootRedirect forwards them to their own world).
function RedirectIfAuthed({ children }) {
  const { user, child, isChild, loading } = useAuth()
  if (loading) return null
  if (user && !isChild) return <Navigate to="/parent" replace />
  if (user || child) return <Navigate to="/" replace />
  return children
}

// Blocks unapproved parent users — renders <WaitingApproval/> in place.
function ApprovalGate({ children }) {
  const { user, isChild } = useAuth()
  if (!isChild && user && !user.approved && !user.is_admin) {
    return <WaitingApproval />
  }
  return children
}

// Page wrapper for mount-time fade-in. No exit animation — that's what was
// breaking nav. The previous page unmounts instantly when the route changes;
// the new page fades from opacity 0 over the token-colored body bg, so there's
// no white flash even though there's no longer a crossfade.
function PageWrapper({ children }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduce ? 0 : 0.22, ease: 'easeInOut' }}
      className="min-h-screen w-full"
    >
      {children}
    </motion.div>
  )
}

export default function App() {
  const { loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FBF7F1' }}>
        <motion.div
          animate={{ scale: [1, 1.08, 1], rotate: [0, 4, -4, 0] }}
          transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
        >
          <img src={kidquestMark} alt="" width={72} height={72} />
        </motion.div>
      </div>
    )
  }

  return (
    <Routes>
        {import.meta.env.DEV && <Route path="/__preview" element={<Preview />} />}
        <Route path="/privacy" element={<Legal doc="privacy" />} />
        <Route path="/terms" element={<Legal doc="terms" />} />
        <Route path="/login" element={
          <RedirectIfAuthed><PageWrapper><Login /></PageWrapper></RedirectIfAuthed>
        } />
        <Route path="/enroll" element={
          <RedirectIfAuthed><Enroll /></RedirectIfAuthed>
        } />
        <Route path="/" element={
          <RequireAuth>
            <ApprovalGate>
              <RootRedirect />
            </ApprovalGate>
          </RequireAuth>
        } />
        <Route path="/parent" element={<RequireParent><ApprovalGate><PageWrapper><ParentDashboard /></PageWrapper></ApprovalGate></RequireParent>} />
        <Route path="/kid/:id" element={<RequireAuth><ApprovalGate><RequireChild><PageWrapper><KidWorld /></PageWrapper></RequireChild></ApprovalGate></RequireAuth>} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
  )
}
