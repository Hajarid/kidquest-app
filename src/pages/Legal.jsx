import React from 'react'
import { useNavigate } from 'react-router-dom'
import { LogoMark } from '../components/common/Logo'

// Privacy Policy + Terms (LANTERN §12 / launch gate). Honest, app-specific
// content — a public kids' product legally MUST have these (COPPA / GDPR-K /
// UK AADC). This is a solid working draft; have counsel review before launch.
// One `updated` date; edit when the content changes.
const UPDATED = 'Juli 2026'
const CONTACT = 'support@kidquest.app'

const PRIVACY = {
  title: 'Datenschutzerklärung',
  intro: `KidQuest ist eine App für Familienaufgaben und Belohnungen. Diese Erklärung beschreibt in einfacher Sprache, was wir sammeln und warum. Wir haben KidQuest datenschutzorientiert entwickelt: keine Werbung und kein Verhaltens-Tracking von Kindern – niemals.`,
  sections: [
    ['Wem unsere Konten gehören', `Nur ein Elternteil oder Erziehungsberechtigter erstellt ein KidQuest-Konto. Bei der Anmeldung bestätigst du, dass du der Elternteil/Erziehungsberechtigte bist, und stimmst der Verarbeitung der Daten deines Kindes wie hier beschrieben zu.`],
    ['Was wir sammeln', `Vom Elternteil: deine E-Mail-Adresse und ein gehashtes Passwort (wir speichern dein Passwort niemals im Klartext). Zu jedem Kind nur das, was du eingibst: ein Vorname (oder Spitzname), ein Avatar, eine gewählte Welt/ein Design sowie die Münzen, Abenteuer, Belohnungen und Aktivitäten, die die App zum Laufen bringen. Optional ein Name + eine PIN, die du festlegst, damit sich ein Kind selbst auf seinem eigenen Gerät anmelden kann.`],
    ['Was wir NICHT sammeln', `Wir sammeln nicht den echten Namen, das Geburtsdatum, Fotos, den Standort, Kontakte oder Werbekennungen des Geräts eines Kindes. Wir schalten keine Werbung von Drittanbietern und laden zur Laufzeit keine Tracker, Analyse-Tools für Kinder oder externe Schriften/CDNs von Drittanbietern.`],
    ['Wie wir es nutzen', `Ausschließlich um den Dienst zu betreiben: jedem Kind seine Abenteuer anzuzeigen, dir deren Genehmigung zu ermöglichen, Münzen und Belohnungen zu verfolgen und – falls aktiviert – dich über Aktivitäten deiner Familie zu benachrichtigen. Wir verkaufen oder teilen keine personenbezogenen Daten.`],
    ['Elternrechte & Kontrollmöglichkeiten', `Du behältst die Kontrolle. Über das Eltern-Dashboard kannst du die Daten jedes Kindes einsehen, bearbeiten oder löschen, die Daten deiner Familie exportieren und dein gesamtes Konto jederzeit löschen. Das Löschen deines Kontos entfernt die Daten deiner Familie dauerhaft aus unseren Systemen.`],
    ['Datenspeicherung & Sicherheit', `Wir speichern deine Daten nur, solange dein Konto aktiv ist. Passwörter und PINs werden gehasht; der Zugriff ist so eingeschränkt, dass eine Familie niemals die Daten einer anderen sehen kann; die Datenübertragung ist verschlüsselt.`],
    ['Kinder unter 13 (COPPA) & unter 16 (DSGVO-K)', `Wir stützen uns auf die überprüfbare elterliche Einwilligung bei der Anmeldung. Falls du glaubst, dass ein Kind uns ohne deine Zustimmung Informationen mitgeteilt hat, kontaktiere uns – wir löschen sie.`],
    ['Kontakt', `Fragen oder Anliegen: ${CONTACT}.`],
  ],
}

const TERMS = {
  title: 'Nutzungsbedingungen',
  intro: `Diese Bedingungen regeln die Nutzung von KidQuest. Mit der Erstellung eines Kontos stimmst du ihnen im Namen deiner Familie zu.`,
  sections: [
    ['Dein Konto', `Du musst mindestens 18 Jahre alt und der Elternteil oder Erziehungsberechtigte der von dir hinzugefügten Kinder sein. Du bist dafür verantwortlich, deine Anmeldedaten und deine Eltern-PIN geheim zu halten, sowie für die Aktivitäten der Konten in deiner Familie.`],
    ['Zulässige Nutzung', `Nutze KidQuest für deine eigene Familie. Versuche nicht, auf die Daten anderer Familien zuzugreifen, den Dienst zu stören oder zu missbrauchen. Wir können Konten sperren, die gegen diese Bedingungen verstoßen.`],
    ['Belohnungen liegen in eurer Verantwortung', `Münzen, Abenteuer und Belohnungen in KidQuest sind ein Werkzeug für deine Familie. Belohnungen in der realen Welt werden von euch vereinbart und gegeben – KidQuest stellt kein Geld oder Preise bereit.`],
    ['Verfügbarkeit', `Wir bemühen uns, KidQuest zuverlässig bereitzustellen, bieten es jedoch „wie besehen“ ohne Gewährleistung an. Wir haften nicht für indirekte oder Folgeschäden, soweit gesetzlich zulässig.`],
    ['Änderungen', `Wir können den Dienst und diese Bedingungen aktualisieren. Wir vermerken das Datum der letzten Änderung; die fortgesetzte Nutzung bedeutet, dass du die Änderungen akzeptierst.`],
    ['Kontakt', `${CONTACT}.`],
  ],
}

export default function Legal({ doc = 'privacy' }) {
  const navigate = useNavigate()
  const d = doc === 'terms' ? TERMS : PRIVACY

  return (
    <div className="min-h-screen w-full" style={{ background: 'var(--brand-night)' }}>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 mb-8">
          <LogoMark size={28} animated={false} glow={false} />
          <span className="font-display font-bold text-white">KidQuest</span>
        </button>

        <h1 className="font-display font-bold text-white text-3xl mb-2" style={{ textWrap: 'balance' }}>{d.title}</h1>
        <p className="text-sm mb-6" style={{ color: '#8B92B0' }}>Zuletzt aktualisiert: {UPDATED}</p>
        <p className="text-base leading-relaxed mb-8" style={{ color: '#C7C3E6', maxWidth: '65ch' }}>{d.intro}</p>

        <div className="space-y-6">
          {d.sections.map(([h, body]) => (
            <section key={h}>
              <h2 className="font-display font-bold text-white text-lg mb-1.5">{h}</h2>
              <p className="text-base leading-relaxed" style={{ color: '#C7C3E6', maxWidth: '65ch' }}>{body}</p>
            </section>
          ))}
        </div>

        <div className="mt-10 pt-6 flex gap-4 text-sm" style={{ borderTop: '1px solid rgba(255,255,255,.1)' }}>
          <button onClick={() => navigate('/privacy')} className="text-white/70 hover:text-white underline">Datenschutz</button>
          <button onClick={() => navigate('/terms')} className="text-white/70 hover:text-white underline">Bedingungen</button>
          <button onClick={() => navigate('/')} className="text-white/70 hover:text-white underline">Startseite</button>
        </div>
      </div>
    </div>
  )
}
