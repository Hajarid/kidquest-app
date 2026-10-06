import React from 'react'

// Top-level crash guard: without it, any render exception unmounts React and
// leaves a permanent white screen. Sits ABOVE all providers so provider bugs
// are caught too — which means no useLang()/tokens here; strings and styles
// are self-contained. German-only build, so no language lookup needed.
const STRINGS = {
  title: 'Etwas ist schiefgelaufen',
  body: 'Auf der Seite ist ein unerwarteter Fehler aufgetreten. Ein Neuladen behebt das meist.',
  reload: 'Neu laden',
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled render error:', error, info?.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    const s = STRINGS
    return (
      <div
        dir="ltr"
        style={{
          minHeight: '100vh', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24,
          background: '#0E1124', color: '#E6E8F2', textAlign: 'center',
          fontFamily: "'Inter', system-ui, sans-serif",
        }}
      >
        <div style={{ fontSize: 40 }} aria-hidden="true">🛠️</div>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#FFFFFF' }}>{s.title}</h1>
        <p style={{ maxWidth: 420, color: '#8B92B0', lineHeight: 1.5 }}>{s.body}</p>
        <button
          onClick={() => window.location.reload()}
          style={{
            marginTop: 8, padding: '12px 28px', borderRadius: 14, border: 0,
            background: '#A78BFA', color: '#1B1140', fontWeight: 700,
            fontSize: 16, cursor: 'pointer',
          }}
        >
          {s.reload}
        </button>
      </div>
    )
  }
}
