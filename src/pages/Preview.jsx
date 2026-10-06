import React from 'react'
import Icon, { ICON_NAMES, DIRECTIONAL } from '../components/Icon'
import ProgressBar from '../components/ProgressBar'
import ScoreBadge from '../components/ScoreBadge'
import EmptyState from '../components/EmptyState'
import AppShell from '../components/AppShell'
import QuestCard from '../components/QuestCard'
import RewardCard from '../components/RewardCard'

/**
 * /__preview — self-hosted primitive gallery (the "Storybook equivalent").
 * Renders the component matrix across the 3 themes × 2 directions so primitives
 * can be reviewed live without auth. Grows as each primitive lands.
 */

const THEMES = [
  { id: 'realm', label: 'Realm (Explorer)' },
  { id: 'sky', label: 'Sky (Princess)' },
  { id: 'command', label: 'Command (Parent/Admin)' },
]
const DIRS = ['ltr', 'rtl']

function Panel({ theme, dir }) {
  return (
    <section
      data-theme={theme}
      dir={dir}
      style={{
        background: 'var(--color-bg-page)',
        color: 'var(--color-text-body)',
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--space-5)',
        boxShadow: 'var(--shadow-2)',
        minWidth: 320,
      }}
    >
      <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
        <strong style={{ color: 'var(--color-text-primary)', fontFamily: 'var(--font-display)' }}>{theme}</strong>
        <span style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)' }}>{dir}</span>
      </header>

      {/* Currency colours (theme-independent tokens) */}
      <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--coin-color)' }}>
          <Icon name="coin" decorative size={22} /> coin
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--star-color)' }}>
          <Icon name="star" decorative size={22} /> star
        </span>
      </div>

      {/* ScoreBadge */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
        <ScoreBadge variant="coin" value={35} size="sm" />
        <ScoreBadge variant="coin" value={1280} size="md" />
        <ScoreBadge variant="star" value={14} size="lg" />
      </div>

      {/* Icon grid — accent colour so currentColor inheritance is visible */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 'var(--space-3)',
        color: 'var(--color-accent)',
      }}>
        {ICON_NAMES.map(name => (
          <div key={name} title={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <Icon name={name} label={name} size={26} />
            <span style={{ color: 'var(--color-text-muted)', fontSize: '10px', textAlign: 'center' }}>
              {name}{DIRECTIONAL.has(name) ? ' ↔' : ''}
            </span>
          </div>
        ))}
      </div>

      {/* QuestCard — four states + tiers */}
      <div style={{ marginTop: 'var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        {['pending', 'done', 'approved', 'locked'].map(st => (
          <QuestCard key={st} icon="🪥" title="Brush teeth" value={3} status={st}
            currency={theme === 'sky' ? 'star' : 'coin'} onActivate={() => {}}
            labels={{ do: 'DO IT!', waiting: 'Waiting for parent', done: 'Done', locked: 'Locked' }} />
        ))}
        <QuestCard icon="📖" title="Read 20 min (Glow)" value={20} status="pending"
          currency={theme === 'sky' ? 'star' : 'coin'} onActivate={() => {}} labels={{ do: 'DO IT!' }} />
        <QuestCard icon="🧹" title="Big chore (Beacon)" value={50} status="pending"
          currency={theme === 'sky' ? 'star' : 'coin'} onActivate={() => {}} labels={{ do: 'DO IT!' }} />
      </div>

      {/* RewardCard — affordable + "never gray out dreams" locked (coin-gap chip) */}
      <div style={{ marginTop: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <RewardCard icon="🍦" name="Ice cream" cost={25} currency={theme === 'sky' ? 'star' : 'coin'}
          affordable impactLabel="You'll have 20 left" onGet={() => {}} getLabel="Get it!" />
        <RewardCard icon="🎁" name="New toy" cost={150} balance={30} currency={theme === 'sky' ? 'star' : 'coin'}
          affordable={false} wishLabel="Wishlist" onWish={() => {}} getLabel="Get it!" />
      </div>

      {/* ProgressBar */}
      <div style={{ marginTop: 'var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <ProgressBar value={12} max={100} label="12 percent"
          caption={<><span>Next: Crystal Caverns</span><span>70 to go (12%)</span></>} />
        <ProgressBar value={3} max={4} size="sm" label="3 of 4 done" tone="success" />
        <ProgressBar value={0} max={100} label="empty" />
        <ProgressBar value={100} max={100} size="lg" label="complete" tone="success" />
      </div>

      {/* EmptyState */}
      <div style={{ marginTop: 'var(--space-5)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
        <div style={{ background: 'var(--color-bg-card)', borderRadius: 'var(--radius-md)' }}>
          <EmptyState icon="gift" title="No rewards yet"
            body="Ask a parent to add some treats to the shop." />
        </div>
        <div style={{ background: 'var(--color-bg-card)', borderRadius: 'var(--radius-md)' }}>
          <EmptyState tone="celebrate" icon="sparkle" title="All quests done!"
            body="See you tomorrow for more."
            action={<button style={{
              background: 'var(--color-accent)', color: 'var(--color-bg-page)',
              border: 0, borderRadius: 'var(--radius-pill)', padding: 'var(--space-2) var(--space-4)',
              fontFamily: 'var(--font-body)', fontWeight: 700, cursor: 'pointer',
            }}>Visit the Map</button>} />
        </div>
      </div>
    </section>
  )
}

export default function Preview() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--brand-night)', padding: 'var(--space-5)' }}>
      <h1 style={{ color: 'var(--color-text-primary)', fontFamily: 'var(--font-body)', marginBottom: 'var(--space-2)' }}>
        KidQuest — Primitives Preview
      </h1>
      <p style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-body)', marginBottom: 'var(--space-5)', fontSize: 'var(--text-sm)' }}>
        Icon ({ICON_NAMES.length} glyphs) · matrix = {THEMES.length} themes × {DIRS.length} directions.
        Directional glyphs (↔) mirror under RTL.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 'var(--space-5)' }}>
        {THEMES.map(t => DIRS.map(d => <Panel key={`${t.id}-${d}`} theme={t.id} dir={d} />))}
      </div>

      <h2 style={{ color: 'var(--color-text-primary)', fontFamily: 'var(--font-body)', margin: 'var(--space-6) 0 var(--space-3)' }}>AppShell</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
        {[
          { theme: 'realm', dir: 'ltr' },
          { theme: 'sky', dir: 'ltr' },
          { theme: 'command', dir: 'ltr' },
          { theme: 'sky', dir: 'rtl' },
        ].map(({ theme, dir }) => (
          <div key={`${theme}-${dir}`} dir={dir} style={{ height: 300, borderRadius: 'var(--radius-lg)', overflow: 'hidden', boxShadow: 'var(--shadow-2)' }}>
            <AppShell
              theme={theme}
              style={{ minHeight: 0, height: '100%' }}
              leading={<button aria-label="Home" style={{ background: 'transparent', border: 0, color: 'var(--color-text-primary)', cursor: 'pointer', display: 'inline-flex' }}><Icon name="home" decorative size={22} /></button>}
              title={`${theme} ${dir}`}
              actions={<ScoreBadge variant={theme === 'sky' ? 'star' : 'coin'} value={42} size="sm" />}
            >
              <EmptyState icon="map" title="Scroll container" body="Main content sits here, themed by tokens. Directional icons flip in RTL." />
            </AppShell>
          </div>
        ))}
      </div>
    </div>
  )
}
