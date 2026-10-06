import React from 'react'
import { useParams, useNavigate, Navigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import EmptyState from '../components/EmptyState'
import WorldShell from './WorldShell'

// /kid/:id — resolves ONE child by id (not by theme), so any family shape works:
// three kids, two kids with the same theme, etc. Centralizes the loading
// skeleton, the empty/not-found state, and the child-can-only-view-self guard
// that used to be a bare `return null` on each page.
export default function KidWorld() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { children, loading } = useApp()
  const { isChild, child: authChild } = useAuth()
  const { t } = useLang()

  // A signed-in kid may only open their own world.
  if (isChild && authChild && String(authChild.id) !== String(id)) {
    return <Navigate to={`/kid/${authChild.id}`} replace />
  }

  const child = children.find(c => String(c.id) === String(id))

  if (!child) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6"
        style={{ background: 'var(--color-bg-page)' }}>
        {loading ? (
          <div className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: 'var(--color-accent)', borderTopColor: 'transparent' }}
            role="status" aria-label="Lädt" />
        ) : (
          <EmptyState
            title={t('kid.worldEmpty')}
            body={t('kid.worldEmptyBody')}
            action={
              <button onClick={() => navigate('/')}
                className="px-5 py-2.5 rounded-xl font-bold"
                style={{ background: 'var(--color-accent)', color: 'var(--color-bg-page)' }}>
                {t('app.backHome')}
              </button>
            }
          />
        )}
      </div>
    )
  }

  // One token-driven shell renders every theme.
  return <WorldShell child={child} />
}
