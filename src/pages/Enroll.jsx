import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Star } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import { AVATAR_OPTIONS } from '../components/common/ChildAvatar'
import WorldEmblem from '../components/common/WorldEmblem'
import { THEME_CHOICES } from '../data/themes'
import kidquestMark from '../assets/brand/kidquest-mark.png'
import enrollFamilyArt from '../assets/enroll/enroll-family.webp'
import addChildArt from '../assets/enroll/add-child.webp'
import familyHouseArt from '../assets/enroll/family-house.webp'

// Enrollment wizard — matches the Figma "Main Screen" flow exactly:
// ENR-01 intro -> ENR-02 parent info -> ENR-03 family name -> ENR-04
// add-child intro -> ENR-05 child details -> ENR-06 child added -> (loop) ->
// ENR-07 review -> submit. Reached only via Welcome's "get started" — that's
// inherently the parent's flow, so there's no role choice here (Choose Role
// lives at /login, for someone who already has an account).
const CREAM = '#FDF6E3'
const INK = '#3A2E12'
const MUTED = '#8A7A50'
const GREEN = '#58C96F'

const AGES = [7, 8, 9, 10]

const STEP_STARS = { parentInfo: 1, familyName: 2, introChild: 3, childDetails: 4, childAdded: 5, review: 6 }
const TOTAL_STARS = 6

export default function Enroll() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const { t, lang } = useLang()

  const [step, setStep] = useState('introFamily')
  const [parent, setParent] = useState({ fullName: '', email: '', password: '' })
  const [familyName, setFamilyName] = useState('')
  const [kids, setKids] = useState([])
  const [draft, setDraft] = useState({ name: '', pin: '', age: 9, avatar: AVATAR_OPTIONS[0].slug, theme: THEME_CHOICES[0].key })
  const [editingIdx, setEditingIdx] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submitParentInfo = () => {
    if (!parent.fullName.trim()) return setError(t('enroll.needName'))
    if (!parent.email.trim() || !parent.email.includes('@')) return setError(t('enroll.needEmailOnly'))
    if (parent.password.length < 6) return setError(t('enroll.needPasswordLength'))
    setError('')
    setStep(kids.length > 0 ? 'review' : 'familyName')
  }

  const submitFamilyName = () => { setStep('introChild') }

  const startChildDetails = (idx = null) => {
    if (idx !== null) {
      setDraft(kids[idx])
      setEditingIdx(idx)
    } else {
      setDraft({ name: '', pin: '', age: 9, avatar: AVATAR_OPTIONS[0].slug, theme: THEME_CHOICES[0].key })
      setEditingIdx(null)
    }
    setStep('childDetails')
  }

  const saveChild = () => {
    if (!draft.name.trim()) return setError(t('enroll.needName'))
    if (!/^\d{4}$/.test(draft.pin)) return setError(t('enroll.needPin'))
    setError('')
    if (editingIdx !== null) {
      setKids(prev => prev.map((k, i) => i === editingIdx ? draft : i))
      setStep('review')
    } else {
      setKids(prev => [...prev, draft])
      setStep('childAdded')
    }
  }

  const finish = async () => {
    setLoading(true); setError('')
    try {
      await register({
        email: parent.email, password: parent.password, familyName: familyName || undefined,
        children: kids.map(k => ({ name: k.name, pin: k.pin, age: k.age, avatar: k.avatar, theme: k.theme })),
        lang,
      })
      navigate('/parent', { replace: true })
    } catch (err) {
      setLoading(false)
      if (err.data?.error === 'Email already registered') {
        setError(t('enroll.emailTaken'))
        setStep('parentInfo')
        return
      }
      setError(err.data?.error === 'usernameTaken' ? t('enroll.usernameTaken') : err.message)
    }
  }

  useEffect(() => {
    document.body.scrollTop = 0
    window.scrollTo(0, 0)
  }, [step])

  return (
    <div className="min-h-[100dvh] w-full" style={{ background: step === 'introFamily' ? undefined : CREAM }}>
      <AnimatePresence mode="wait">
        <motion.div key={step}
          initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}>
          {step === 'introFamily' && (
            <NatureIntro t={t} image={enrollFamilyArt} onNext={() => setStep('parentInfo')} onBack={() => navigate('/')} ctaKey="enroll.introFamilyCta" />
          )}
          {step === 'parentInfo' && (
            <FormStep stars={STEP_STARS.parentInfo} title={t('enroll.parentTitle')} error={error} onNext={submitParentInfo} onBack={() => setStep('introFamily')} ctaKey="enroll.continue">
              <Field label={t('enroll.fullName')} value={parent.fullName} placeholder={t('enroll.fullNamePlaceholder')}
                onChange={v => setParent({ ...parent, fullName: v })} />
              <Field label={t('enroll.email')} value={parent.email} placeholder={t('enroll.emailPlaceholder')} type="email"
                onChange={v => setParent({ ...parent, email: v })} />
              <Field label={t('enroll.password')} value={parent.password} type="password" hint={t('enroll.passwordHint')}
                onChange={v => setParent({ ...parent, password: v })} />
            </FormStep>
          )}
          {step === 'familyName' && (
            <FormStep stars={STEP_STARS.familyName} title={t('enroll.familyTitle')} error={error} onNext={submitFamilyName} onBack={() => setStep('parentInfo')} ctaKey="enroll.continue">
              <img src={familyHouseArt} alt="" className="h-64 w-auto object-contain mx-auto mb-2" />
              <Field label={t('enroll.familyName')} value={familyName} placeholder={t('enroll.familyNamePlaceholder')}
                onChange={setFamilyName} />
            </FormStep>
          )}
          {step === 'introChild' && (
            <FormStep stars={STEP_STARS.introChild} title={t('enroll.addChildTitle')} onNext={() => startChildDetails(null)} onBack={() => setStep('familyName')} ctaKey="enroll.addChildCta">
              <img src={addChildArt} alt="" className="h-80 w-auto object-contain mx-auto" />
            </FormStep>
          )}
          {step === 'childDetails' && (
            <ChildDetailsStep t={t} draft={draft} setDraft={setDraft} error={error} onSave={saveChild}
              onBack={() => setStep(editingIdx !== null || kids.length > 0 ? 'review' : 'introChild')} />
          )}
          {step === 'childAdded' && (
            <ChildAddedStep t={t} child={kids[kids.length - 1]} onAddAnother={() => startChildDetails(null)} onContinue={() => setStep('review')}
              onBack={() => setStep('review')} />
          )}
          {step === 'review' && (
            <ReviewStep t={t} parent={parent} kids={kids} loading={loading} error={error}
              onEditChild={startChildDetails} onAddAnother={() => startChildDetails(null)} onFinish={finish}
              onBack={() => setStep('childAdded')} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function ProgressStars({ filled = 0, total = TOTAL_STARS }) {
  return (
    <div className="flex gap-2 justify-center pt-8 pb-2">
      {Array.from({ length: total }, (_, i) => (
        <Star key={i} size={18} fill={i < filled ? GREEN : 'none'} stroke={i < filled ? GREEN : '#C9C9CE'} strokeWidth={2} />
      ))}
    </div>
  )
}

function PurpleButton({ children, onClick, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} className="btn-candy w-full" style={{ opacity: disabled ? 0.6 : 1 }}>
      {children}
    </button>
  )
}

function OutlineButton({ children, onClick }) {
  return (
    <button onClick={onClick} className="w-full py-3.5 rounded-2xl font-semibold text-base"
      style={{ background: '#FFFFFF', color: INK, border: '1px solid rgba(0,0,0,0.12)' }}>
      {children}
    </button>
  )
}

// Matches the back pill already used on Login/ChooseRole — same shape, same
// translucent-white-on-cream-or-green-gradient treatment, so it reads as one
// consistent "back" affordance across the whole auth/enroll flow.
function BackButton({ onClick }) {
  const { t } = useLang()
  return (
    <button
      onClick={onClick}
      aria-label={t('login.back')}
      className="absolute top-4 start-4 z-10 px-3.5 py-2 rounded-full text-sm font-semibold transition-colors"
      style={{ color: INK, background: 'rgba(255,255,255,0.7)' }}
    >
      ← {t('login.back')}
    </button>
  )
}

function NatureIntro({ t, image, onNext, onBack, ctaKey }) {
  return (
    <div className="relative min-h-[100dvh] flex flex-col items-center justify-center gap-10 px-6 py-10"
      style={{ background: 'linear-gradient(180deg, #E9F7EC 0%, #F5FBF3 55%, #EFF9E9 100%)' }}>
      <BackButton onClick={onBack} />
      <img src={image} alt="" className="h-80 w-auto object-contain drop-shadow-md" />
      <div className="w-full max-w-sm">
        <PurpleButton onClick={onNext}>{t(ctaKey)}</PurpleButton>
      </div>
    </div>
  )
}

function FormStep({ stars, title, children, error, onNext, onBack, ctaKey }) {
  const { t } = useLang()
  return (
    <div className="relative min-h-[100dvh] flex flex-col px-6 pb-10" style={{ background: CREAM }}>
      <BackButton onClick={onBack} />
      {stars ? <ProgressStars filled={stars} /> : <div className="h-8" />}
      <h1 className="font-display font-bold text-2xl mt-6 mb-6" style={{ color: INK }}>{title}</h1>
      <div className="flex-1 space-y-5">{children}</div>
      {error && <p className="text-sm mb-3" style={{ color: '#DC2626' }}>{error}</p>}
      <PurpleButton onClick={onNext}>{t(ctaKey)}</PurpleButton>
    </div>
  )
}

function Field({ label, value, onChange, placeholder, type = 'text', hint, inputMode, maxLength }) {
  const id = React.useId()
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold mb-1.5" style={{ color: INK }}>{label}</label>
      <input id={id} type={type} value={value} placeholder={placeholder} inputMode={inputMode} maxLength={maxLength}
        onChange={e => onChange(e.target.value)}
        className="w-full px-4 py-3 rounded-2xl text-base focus:outline-none focus:ring-2"
        style={{ background: '#FFFFFF', border: '1px solid rgba(0,0,0,0.12)', color: INK }} />
      {hint && <p className="text-xs mt-1" style={{ color: MUTED }}>{hint}</p>}
    </div>
  )
}

function ChildDetailsStep({ t, draft, setDraft, error, onSave, onBack }) {
  return (
    <div className="relative min-h-[100dvh] flex flex-col px-6 pb-10" style={{ background: CREAM }}>
      <BackButton onClick={onBack} />
      <ProgressStars filled={STEP_STARS.childDetails} />
      <h1 className="font-display font-bold text-2xl mt-6 mb-6" style={{ color: INK }}>{t('enroll.childTitle')}</h1>

      <div className="space-y-5 flex-1">
        <Field label={t('enroll.childName')} value={draft.name} placeholder={t('enroll.childNamePlaceholder')}
          onChange={v => setDraft({ ...draft, name: v })} />

        <Field label={t('enroll.pin')} value={draft.pin} placeholder={t('enroll.pinPlaceholder')} type="password"
          hint={t('enroll.pinHint')} inputMode="numeric" maxLength={4}
          onChange={v => setDraft({ ...draft, pin: v.replace(/\D/g, '').slice(0, 4) })} />

        <div>
          <p className="text-sm font-semibold mb-2" style={{ color: INK }}>{t('enroll.age')}</p>
          <div className="flex flex-wrap gap-2">
            {AGES.map(a => {
              const active = draft.age === a
              return (
                <button key={a} onClick={() => setDraft({ ...draft, age: a })}
                  className="w-12 h-11 rounded-xl font-bold text-base"
                  style={active
                    ? { background: 'rgba(88,201,111,0.15)', border: `2px solid ${GREEN}`, color: '#1E8449' }
                    : { background: '#FFFFFF', border: '1px solid rgba(0,0,0,0.12)', color: INK }}>
                  {a}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold mb-2" style={{ color: INK }}>{t('enroll.avatarLabel')}</p>
          <div className="grid grid-cols-4 gap-3 justify-items-center">
            {AVATAR_OPTIONS.map(opt => {
              const active = draft.avatar === opt.slug
              return (
                <button key={opt.slug} onClick={() => setDraft({ ...draft, avatar: opt.slug })}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden flex items-center justify-center"
                  style={{ background: '#F3F1EC', boxShadow: active ? `0 0 0 3px ${GREEN}` : '0 0 0 1px rgba(0,0,0,0.12)' }}>
                  <img src={opt.src} alt="" className="w-full h-full object-contain object-bottom" />
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold mb-2" style={{ color: INK }}>{t('enroll.themeLabel')}</p>
          <div className="grid grid-cols-2 gap-3">
            {THEME_CHOICES.map(choice => {
              const active = draft.theme === choice.key
              return (
                <button key={choice.key} type="button" onClick={() => setDraft({ ...draft, theme: choice.key })}
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl font-semibold text-sm"
                  style={active
                    ? { background: 'rgba(88,201,111,0.15)', border: `2px solid ${GREEN}`, color: '#1E8449' }
                    : { background: '#FFFFFF', border: '1px solid rgba(0,0,0,0.12)', color: INK }}>
                  <WorldEmblem theme={choice.tokenTheme} size={26} /> {t(choice.labelKey)}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="mt-8">
        {error && <p className="text-sm mb-3" style={{ color: '#DC2626' }}>{error}</p>}
        <PurpleButton onClick={onSave}>{t('enroll.saveChild')}</PurpleButton>
      </div>
    </div>
  )
}

function ChildAddedStep({ t, child, onAddAnother, onContinue, onBack }) {
  const opt = AVATAR_OPTIONS.find(a => a.slug === child.avatar)
  return (
    <div className="relative min-h-[100dvh] flex flex-col px-6 pb-10" style={{ background: CREAM }}>
      <BackButton onClick={onBack} />
      <ProgressStars filled={STEP_STARS.childAdded} />
      <h1 className="font-display font-bold text-2xl mt-6 mb-8 text-center" style={{ color: INK }}>
        {t('enroll.childReady', { name: child.name })}
      </h1>
      <div className="flex-1 flex items-center justify-center">
        <div className="w-56 h-56 rounded-full flex flex-col items-center justify-center gap-2"
          style={{ background: 'rgba(63,190,107,0.14)' }}>
          <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center" style={{ background: '#FFFFFF' }}>
            <img src={opt?.src} alt="" className="w-full h-full object-contain object-bottom" />
          </div>
          <p className="font-bold text-lg" style={{ color: INK }}>{child.name}</p>
          <p className="text-sm" style={{ color: MUTED }}>{t('enroll.ageGroup', { range: child.age })}</p>
        </div>
      </div>
      <div className="space-y-3">
        <OutlineButton onClick={onAddAnother}>{t('enroll.addAnotherChild')}</OutlineButton>
        <PurpleButton onClick={onContinue}>{t('enroll.continue')}</PurpleButton>
      </div>
    </div>
  )
}

function ReviewStep({ t, parent, kids, loading, error, onEditChild, onAddAnother, onFinish, onBack }) {
  return (
    <div className="relative min-h-[100dvh] flex flex-col px-6 pb-10" style={{ background: CREAM }}>
      <BackButton onClick={onBack} />
      <ProgressStars filled={STEP_STARS.review} />
      <h1 className="font-display font-bold text-2xl mt-6 mb-6" style={{ color: INK }}>{t('enroll.reviewTitle')}</h1>

      <div className="space-y-3 flex-1">
        <div className="flex items-center gap-3 rounded-2xl p-3" style={{ background: '#FFFFFF', border: '1px solid rgba(0,0,0,0.1)' }}>
          <div className="w-11 h-11 rounded-full flex items-center justify-center text-xl" style={{ background: 'rgba(63,190,107,0.15)' }}>🧑</div>
          <div className="flex-1 min-w-0">
            <p className="font-bold truncate" style={{ color: INK }}>{parent.fullName}</p>
            <p className="text-sm" style={{ color: MUTED }}>{t('enroll.parentRole')}</p>
          </div>
        </div>
        {kids.map((k, i) => {
          const opt = AVATAR_OPTIONS.find(a => a.slug === k.avatar)
          return (
            <div key={i} className="flex items-center gap-3 rounded-2xl p-3" style={{ background: '#FFFFFF', border: '1px solid rgba(0,0,0,0.1)' }}>
              <div className="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0" style={{ background: '#F3F1EC' }}>
                <img src={opt?.src} alt="" className="w-full h-full object-contain object-bottom" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold truncate" style={{ color: INK }}>{k.name}</p>
                <p className="text-sm" style={{ color: MUTED }}>{t('enroll.childRole', { range: k.age })}</p>
              </div>
              <button onClick={() => onEditChild(i)} className="text-sm font-semibold" style={{ color: '#7C3AED' }}>{t('enroll.edit')}</button>
            </div>
          )
        })}
      </div>

      {error && <p className="text-sm mb-3" style={{ color: '#DC2626' }}>{error}</p>}
      <div className="space-y-3 mt-6">
        <OutlineButton onClick={onAddAnother}>{t('enroll.addAnotherChild')}</OutlineButton>
        <PurpleButton onClick={onFinish} disabled={loading}>{loading ? '…' : t('enroll.finish')}</PurpleButton>
      </div>
    </div>
  )
}
