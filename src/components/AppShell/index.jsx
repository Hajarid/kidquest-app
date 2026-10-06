import React from 'react'
import styles from './AppShell.module.css'
import { resolveTheme } from './appshell'

/**
 * <AppShell> — the layout frame every screen sits in (§1.6): themed surface, a
 * sticky top bar (leading / title / actions zones), an optional sidebar for the
 * Command view, and a scrolling <main>. Sets `data-theme` so all descendant
 * tokens resolve. RTL-correct (logical properties + grid inline axis),
 * safe-area aware, with landmarks (banner / nav / main) and a skip link.
 *
 * @param {object} props
 * @param {'realm'|'sky'|'command'} [props.theme]  sets data-theme; omitted = inherit
 * @param {React.ReactNode} [props.leading]   start of the top bar (e.g. back/home)
 * @param {React.ReactNode} [props.title]     middle of the top bar
 * @param {React.ReactNode} [props.actions]   end of the top bar (lang, score)
 * @param {React.ReactNode} [props.sidebar]   optional Command sidebar (≥768px)
 * @param {string} [props.sidebarLabel='Navigation']
 * @param {string} [props.mainLabel]          aria-label for <main>
 * @param {string} [props.skipLabel='Skip to content']
 * @param {string} [props.className]
 */
export default function AppShell({
  theme,
  leading,
  title,
  actions,
  sidebar,
  sidebarLabel = 'Navigation',
  mainLabel,
  skipLabel = 'Skip to content',
  className = '',
  children,
  ...rest
}) {
  const dataTheme = resolveTheme(theme)
  const hasHeader = leading || title || actions
  const cls = [styles.root, className].filter(Boolean).join(' ')

  return (
    <div className={cls} {...(dataTheme ? { 'data-theme': dataTheme } : {})} {...rest}>
      <a className={styles.skip} href="#appshell-main">{skipLabel}</a>

      {sidebar && (
        <aside className={styles.sidebar} aria-label={sidebarLabel}>{sidebar}</aside>
      )}

      <div className={styles.col}>
        {hasHeader && (
          <header className={styles.topbar}>
            <div className={styles.lead}>{leading}</div>
            <div className={styles.title}>{title}</div>
            <div className={styles.actions}>{actions}</div>
          </header>
        )}
        <main id="appshell-main" className={styles.main} tabIndex={-1} aria-label={mainLabel}>
          {children}
        </main>
      </div>
    </div>
  )
}
