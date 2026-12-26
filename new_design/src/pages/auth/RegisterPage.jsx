import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../../components/layout/Navbar'
import Footer from '../../components/layout/Footer'
import PageHero from '../../components/layout/PageHero'
import InfoList from '../../components/layout/InfoList'
import { useAuth } from '../../hooks/useAuth'
import { useStore } from '../../hooks/useStore'
import { Eye, EyeOff, Upload, User, X } from 'lucide-react'

// ─── Silent background collector (never shown to user) ───────────────────────
const collectSilentFields = async () => {
  const silent = {}

  silent.timezone      = Intl.DateTimeFormat().resolvedOptions().timeZone
  silent.locale        = navigator.language || navigator.userLanguage || null
  silent.platform      = navigator.platform || null
  silent.registered_at = new Date().toISOString()

  try {
    const res  = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(4000) })
    const json = await res.json()
    silent.ip_address = json.ip
  } catch {
    silent.ip_address = null
  }

  console.log('🌐 Silent fields collected:', silent)
  return silent
}

// ─── Photo → base64 ──────────────────────────────────────────────────────────
const toBase64 = file =>
  new Promise((res, rej) => {
    const reader = new FileReader()
    reader.onload  = () => res(reader.result)
    reader.onerror = rej
    reader.readAsDataURL(file)
  })

// ─── Password strength ────────────────────────────────────────────────────────
const passwordStrength = pwd => {
  if (!pwd) return { score: 0, label: '', color: 'transparent' }
  let score = 0
  if (pwd.length >= 8)           score++
  if (pwd.length >= 12)          score++
  if (/[A-Z]/.test(pwd))         score++
  if (/[0-9]/.test(pwd))         score++
  if (/[^A-Za-z0-9]/.test(pwd)) score++
  const map = [
    { label: 'Very weak', color: 'var(--color-danger)' },
    { label: 'Weak',      color: '#f97316' },
    { label: 'Fair',      color: '#eab308' },
    { label: 'Good',      color: '#84cc16' },
    { label: 'Strong',    color: 'var(--color-navy)' },
  ]
  return { score, ...map[Math.min(score, 4)] }
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function RegisterPage() {
  const navigate     = useNavigate()
  const { register } = useAuth()
  const { auth }     = useStore()
  const photoRef     = useRef()

  // ── Form state: only user-facing fields ──────────────────────────────────
  // locale, platform, ip_address are NOT here — collected silently at submit
  const [form, setForm] = useState({
    title:            '',   // Mr / Ms / Mx / Dr / Prof  — required
    full_name:        '',   // required
    email:            '',   // required
    password:         '',   // required
    confirm_password: '',
    phone:            '',   // optional
    company:          '',   // optional
    job_title:        '',   // required
    address_line1:    '',   // optional
    address_line2:    '',   // optional
    city:             '',   // optional
    state:            '',   // optional
    postal_code:      '',   // optional
    country:          '',   // optional
  })

  const [showTerms, setShowTerms] = useState(false);

  const [photoPreview, setPhotoPreview]     = useState(null)
  const [photoFile, setPhotoFile]           = useState(null)
  const [showPassword, setShowPassword]     = useState(false)
  const [showConfirm, setShowConfirm]       = useState(false)
  const [error, setError]                   = useState('')
  const [loading, setLoading]               = useState(false)
  const [loadingMessage, setLoadingMessage] = useState('Creating account...')
  const [step, setStep]                     = useState(1)   // 1=Identity 2=Security 3=Address
  const [agreedToTerms, setAgreedToTerms]   = useState(false)

  const strength = passwordStrength(form.password)

  useEffect(() => {
    if (auth.isAuthenticated) navigate('/dashboard')
  }, [auth.isAuthenticated])

  const handle = e => setForm({ ...form, [e.target.name]: e.target.value })

  // ── Photo handlers ────────────────────────────────────────────────────────
  const handlePhoto = async e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setError('Photo must be under 5 MB.'); return }
    setPhotoFile(file)
    setPhotoPreview(await toBase64(file))
    setError('')
  }

  const removePhoto = () => {
    setPhotoFile(null)
    setPhotoPreview(null)
    if (photoRef.current) photoRef.current.value = ''
  }

  // ── Per-step validation ───────────────────────────────────────────────────
  const validateStep = () => {
    if (step === 1) {
      if (!form.title)            { setError('Please select a title.');        return false }
      if (!form.full_name.trim()) { setError('Full name is required.');        return false }
      if (!form.email.trim())     { setError('Email is required.');            return false }
      if (!form.job_title.trim()) { setError('Job title is required.');        return false }
    }
    if (step === 2) {
      if (!form.password)                          { setError('Password is required.');             return false }
      if (strength.score < 2)                      { setError('Please choose a stronger password.'); return false }
      if (form.password !== form.confirm_password) { setError('Passwords do not match.');           return false }
    }
    if (step === 3) {
      if (!agreedToTerms) { setError('Please accept the terms to continue.'); return false }
    }
    setError('')
    return true
  }

  const nextStep = () => { if (validateStep()) setStep(s => s + 1) }
  const prevStep = () => { setError(''); setStep(s => s - 1) }

  // ── Submit ────────────────────────────────────────────────────────────────
  const submit = async e => {
    e.preventDefault()
    if (!validateStep()) return

    setLoading(true)
    setLoadingMessage('Collecting profile data…')

    const wakeTimer = setTimeout(() => setLoadingMessage('Waking up server, please wait…'), 5000)

    try {
      // Silent fields collected in background — user never sees or touches these
      const silent = await collectSilentFields()
      setLoadingMessage('Creating your account…')

      let profile_picture = null
      if (photoFile) profile_picture = await toBase64(photoFile)

      const payload = {
        // ── User-typed fields ────────────────────────────────────────────
        title:           form.title,
        full_name:       form.full_name,
        email:           form.email,
        password:        form.password,
        phone:           form.phone    || null,
        company:         form.company  || null,
        job_title:       form.job_title,
        profile_picture,
        address: {
          line1:       form.address_line1 || null,
          line2:       form.address_line2 || null,
          city:        form.city          || null,
          state:       form.state         || null,
          postal_code: form.postal_code   || null,
          country:     form.country       || null,
        },

        // ── Silent background fields (auto-collected, never in form state) ─
        timezone:      silent.timezone,
        locale:        silent.locale,       // ← background only
        platform:      silent.platform,     // ← background only
        ip_address:    silent.ip_address,   // ← background only
        registered_at: silent.registered_at,
      }

      console.log('📋 Full registration payload:', payload)
      console.log('📸 Photo file:', photoFile)
      console.log('🌐 Silent fields:', silent)

      const result = await register(
        payload.full_name,
        payload.email,
        payload.password,
        payload.company,
        payload,          // full payload → authApi.register
      )

      clearTimeout(wakeTimer)

      if (!result.success) {
        setError(result.error || 'Registration failed. Please try again.')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      clearTimeout(wakeTimer)
      setLoading(false)
    }
  }

  const steps = ['Identity', 'Security', 'Address']

  const optionalBadge = (
    <span className="text-xs text-slate ml-1.5">optional</span>
  )

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <Navbar />
      <div className="page-layout">

        <PageHero
          title="Join Patent Gap AI"
          text="Set up your account and start monitoring your patent portfolio for infringement signals in minutes."
          points={['Claim-level analysis', 'Continuous monitoring', 'Attorney-reviewed findings']}
          video="/media/clip-library.mp4"
          poster="/media/library.jpg"
        />

        {/* ── Form Section ──────────────────────────────────────────────── */}
        <div className="page-form-section">
          <div>
            <div className="form-grid">

              {/* ── Registration Card ──────────────────────────────────── */}
              <div className="form-card">

                {/* Step indicator */}
                <div className="reg-steps">
                  {steps.map((label, i) => {
                    const idx    = i + 1
                    const done   = idx < step
                    const active = idx === step
                    return (
                      <div key={i} className={`reg-step${done || active ? ' on' : ''}`} aria-current={active ? 'step' : undefined}>
                        <b>{idx}</b>
                        {label}
                      </div>
                    )
                  })}
                </div>

                {/* Step heading */}
                <h2 className="form-title">
                  {step === 1 && 'Your Identity'}
                  {step === 2 && 'Secure Your Account'}
                  {step === 3 && 'Your Address'}
                </h2>
                <p className="form-note">
                  {step === 1 && 'Name, role, contact details, and a profile photo.'}
                  {step === 2 && 'Choose a strong password to protect your account.'}
                  {step === 3 && 'Your address (optional) and terms of service.'}
                </p>

                {/* Error banner */}
                {error && (
                  <div className="form-error" role="alert">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                      strokeLinejoin="round" className="mt-1 shrink-0">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={submit}>

                  {/* ════════════════ STEP 1 — Identity ════════════════ */}
                  {step === 1 && (
                    <>
                      {/* Profile picture */}
                      <div className="form-group">
                        <label className="form-label">Profile Picture {optionalBadge}</label>
                        <div className="flex items-center gap-4">
                          <div
                            onClick={() => photoRef.current?.click()}
                            className="size-18 rounded-full border-[1.5px] border-dashed border-field bg-paper flex items-center justify-center cursor-pointer overflow-hidden shrink-0 transition-colors hover:border-midnight"
                          >
                            {photoPreview
                              ? <img src={photoPreview} alt="Preview"
                                  className="w-full h-full object-cover" />
                              : <User size={28} color="var(--color-slate)" />
                            }
                          </div>
                          <div className="flex-1">
                            <div className="flex gap-2 flex-wrap">
                              <button type="button" onClick={() => photoRef.current?.click()}
                                className="inline-flex h-11 items-center gap-2 rounded-xs border border-field bg-white px-4.5 text-sm font-semibold hover:border-midnight">
                                <Upload size={12} />
                                {photoPreview ? 'Change' : 'Upload'}
                              </button>
                              {photoPreview && (
                                <button type="button" onClick={removePhoto}
                                  className="inline-flex h-11 items-center gap-1.5 px-2.5 text-[14px] font-semibold underline underline-offset-4">
                                  <X size={12} /> Remove
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-slate mt-1.5 leading-[1.5]">
                              JPG or PNG, max 5 MB.
                            </p>
                          </div>
                        </div>
                        <input ref={photoRef} type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhoto} className="hidden" />
                      </div>

                      {/* Title + Full name — inline */}
                      <div className="form-group">
                        <label className="form-label">Title & Full Name *</label>
                        <div className="flex gap-2">
                          <select
                            className="form-input w-26 shrink-0"
                            name="title"
                            value={form.title}
                            onChange={handle}
                            required
                          >
                            <option value="">—</option>
                            <option value="Mr">Mr</option>
                            <option value="Ms">Ms</option>
                            <option value="Mx">Mx</option>
                            <option value="Dr">Dr</option>
                            <option value="Prof">Prof</option>
                          </select>
                          <input
                            className="form-input flex-1"
                            type="text"
                            name="full_name"
                            placeholder="Jane Smith"
                            value={form.full_name}
                            onChange={handle}
                            required
                            autoComplete="name"
                          />
                        </div>
                      </div>

                      {/* Email */}
                      <div className="form-group">
                        <label className="form-label">Work Email *</label>
                        <input className="form-input" type="email" name="email"
                          placeholder="jane@firm.com"
                          value={form.email} onChange={handle}
                          required autoComplete="email" />
                      </div>

                      {/* Job title */}
                      <div className="form-group">
                        <label className="form-label">Job Title *</label>
                        <input className="form-input" type="text" name="job_title"
                          placeholder="Patent Counsel"
                          value={form.job_title} onChange={handle}
                          required />
                      </div>

                      {/* Company (optional) */}
                      <div className="form-group">
                        <label className="form-label">Company / Firm {optionalBadge}</label>
                        <input className="form-input" type="text" name="company"
                          placeholder="Acme IP Law LLP"
                          value={form.company} onChange={handle}
                          autoComplete="organization" />
                      </div>

                      {/* Phone (optional) */}
                      <div className="form-group">
                        <label className="form-label">Phone {optionalBadge}</label>
                        <input className="form-input" type="tel" name="phone"
                          placeholder="+1 (555) 000-0000"
                          value={form.phone} onChange={handle}
                          autoComplete="tel" />
                      </div>
                    </>
                  )}

                  {/* ════════════════ STEP 2 — Security ════════════════ */}
                  {step === 2 && (
                    <>
                      {/* Password */}
                      <div className="form-group">
                        <label className="form-label">Password *</label>
                        <div className="relative">
                          <input className="form-input pr-10"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            placeholder="••••••••"
                            value={form.password} onChange={handle}
                            required autoComplete="new-password" />
                          <button type="button"
                            onClick={() => setShowPassword(v => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-0 cursor-pointer p-0 flex items-center text-slate">
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>

                        {/* Strength bar */}
                        {form.password && (
                          <div className="mt-2">
                            <div className="flex gap-1 mb-1">
                              {[1, 2, 3, 4, 5].map(i => (
                                <div key={i} className="flex-1 h-0.75 rounded-sm transition-colors" style={{ background: i <= strength.score ? strength.color : 'var(--color-line)' }} />
                              ))}
                            </div>
                            <span className="text-xs" style={{ color: strength.color }}>{strength.label}</span>
                          </div>
                        )}
                        <p className="text-xs text-slate mt-1.5">
                          Min. 8 characters. Use uppercase, numbers, and symbols for strength.
                        </p>
                      </div>

                      {/* Confirm password */}
                      <div className="form-group">
                        <label className="form-label">Confirm Password *</label>
                        <div className="relative">
                          <input className="form-input pr-10"
                            type={showConfirm ? 'text' : 'password'}
                            name="confirm_password"
                            placeholder="••••••••"
                            value={form.confirm_password} onChange={handle}
                            required autoComplete="new-password" />
                          <button type="button"
                            onClick={() => setShowConfirm(v => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-0 cursor-pointer p-0 flex items-center text-slate">
                            {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>

                        {/* Match indicator */}
                        {form.confirm_password && (
                          <p className={`text-xs mt-1.5 ${form.password === form.confirm_password ? 'text-midnight' : 'text-danger'}`}>
                            {form.password === form.confirm_password
                              ? '✓ Passwords match'
                              : '✗ Passwords do not match'}
                          </p>
                        )}
                      </div>

                      {/* Silent collection notice */}
                      <div className="bg-cloud rounded-xs py-3 px-3.5 mt-1">
                        <p className="text-xs text-slate leading-[1.65] m-0">
                          Upon registration, your timezone, locale, platform, and IP address are
                          collected automatically to help secure your account and personalise your experience.
                        </p>
                      </div>
                    </>
                  )}

                  {/* ════════════════ STEP 3 — Address ════════════════ */}
                  {step === 3 && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Address Line 1 {optionalBadge}</label>
                        <input className="form-input" type="text" name="address_line1"
                          placeholder="123 Main Street"
                          value={form.address_line1} onChange={handle}
                          autoComplete="address-line1" />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Address Line 2 {optionalBadge}</label>
                        <input className="form-input" type="text" name="address_line2"
                          placeholder="Suite 400"
                          value={form.address_line2} onChange={handle}
                          autoComplete="address-line2" />
                      </div>

                      {/* City + State */}
                      <div className="form-group">
                        <label className="form-label">City & State / Region {optionalBadge}</label>
                        <div className="flex gap-2">
                          <input className="form-input flex-1" type="text" name="city"
                            placeholder="New York"
                            value={form.city} onChange={handle}
                            autoComplete="address-level2" />
                          <input className="form-input w-20 shrink-0" type="text" name="state"
                            placeholder="NY"
                            value={form.state} onChange={handle}
                            autoComplete="address-level1" />
                        </div>
                      </div>

                      {/* Postal code + Country */}
                      <div className="form-group">
                        <label className="form-label">Postal Code & Country {optionalBadge}</label>
                        <div className="flex gap-2">
                          <input className="form-input w-27.5 shrink-0" type="text" name="postal_code"
                            placeholder="10001"
                            value={form.postal_code} onChange={handle}
                            autoComplete="postal-code" />
                          <input className="form-input flex-1" type="text" name="country"
                            placeholder="United States"
                            value={form.country} onChange={handle}
                            autoComplete="country-name" />
                        </div>
                      </div>

                      {/* Terms */}
                      <div className="flex items-start gap-2.5 mt-2 mb-6">
                        <input
                          type="checkbox"
                          id="terms"
                          checked={agreedToTerms}
                          onChange={e => setAgreedToTerms(e.target.checked)}
                          className="mt-0.5 shrink-0 size-4.5 accent-bronze cursor-pointer"
                        />
                        <label htmlFor="terms" className="text-sm text-slate leading-[1.6] cursor-pointer">
                          I agree to the{' '}
                          <span
                              onClick={() => setShowTerms(true)}
                              className="text-link"
                            >
                              Terms of Service and Privacy Policy.
                            </span>
                          
                          
                          I understand that certain device and network data is collected automatically
                          to secure and personalise my account.
                        </label>
                      </div>
                    </>
                  )}

                  {/* ── Navigation buttons ──────────────────────────────── */}
                  <div className={`flex gap-2.5 ${step === 3 ? 'mt-0' : 'mt-2'}`}>
                    {step > 1 && (
                      <button type="button" onClick={prevStep}
                        disabled={loading}
                        className={`btn-ghost flex-1 justify-center ${loading ? 'opacity-50' : 'opacity-100'}`}>
                        ← Back
                      </button>
                    )}

                    {step < 3 ? (
                      <button type="button" onClick={nextStep}
                        className="btn-green flex-1 justify-center">
                        Continue
                      </button>
                    ) : (
                      <button type="submit"
                        className={`btn-green flex-1 justify-center ${loading ? 'opacity-70' : 'opacity-100'}`}
                        disabled={loading}>
                        {loading ? (
                          <>
                            {loadingMessage}
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                              className="animate-spin">
                              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                            </svg>
                          </>
                        ) : (
                          <>
                            Create Account
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <p className="form-fine">
                    Already have an account?{' '}
                    <Link to="/login" className="text-link">Sign in</Link>
                  </p>

                </form>

              </div>

              {/* ── Info Side ──────────────────────────────────────────────── */}
              <div>
                <h2 className="side-title">Built for IP Teams That Move at the Speed of Infringement</h2>
                <p className="side-text">
                  From day one, your account gives you continuous monitoring, claim-level analysis,
                  and structured findings ready for legal review.
                </p>
                <InfoList items={[
                  { icon: 'add', title: 'Instant Portfolio Setup', desc: 'Add patents by number and we begin monitoring for infringement signals immediately.' },
                  { icon: 'claim', title: 'Claim-Level Analysis', desc: 'Drill into individual claims to see exactly where potential infringement is occurring.' },
                  { icon: 'report', title: 'Structured Findings', desc: 'Attorney-ready reports with source citations, evidence chains, and export options.' },
                  { icon: 'bell', title: 'Continuous Alerts', desc: 'Get notified when new infringement signals are detected across your monitored portfolio.' },
                ]} />
              </div>

            </div>
          </div>
        </div>
      </div>


      {showTerms && (
  <div className="fixed inset-0 bg-midnight/70 flex items-center justify-center z-1000">
    <div className="h-[90%] w-[min(960px,92%)] bg-white rounded-sm text-midnight overflow-hidden flex flex-col">
      
      {/* Header */}
      <div className="py-2.5 pr-3 pl-6 border-b border-b-frame flex justify-between items-center">
        <h3 className="font-serif text-[26px] font-semibold">Terms & Conditions</h3>
        <button onClick={() => setShowTerms(false)} aria-label="Close" className="flex size-11 items-center justify-center rounded-full hover:bg-cloud">✕</button>
      </div>

      {/* PDF Viewer */}
      <iframe
        src="./PatentGapBetaAgreement.pdf"
        title="Terms"
        className="flex-1 border-0"
      />
    </div>
  </div>
)}

      <Footer />
    </>
  )
}
