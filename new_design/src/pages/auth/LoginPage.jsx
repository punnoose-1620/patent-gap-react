import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import InfoList from '../../components/layout/InfoList'
import { useAuth } from '../../hooks/useAuth'
import { useStore } from '../../hooks/useStore'
import { Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState('Signing in...')
  const navigate = useNavigate()
  const { login } = useAuth()
  const { auth } = useStore()

  

  const handle = e => setForm({ ...form, [e.target.name]: e.target.value })

 const submit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    setLoadingMessage('Signing in...')

    const wakeTimer = setTimeout(() => {
      setLoadingMessage('Waking up server, please wait...')
    }, 5000)

    try {
      const result = await login(form.email, form.password)
      console.log('Result:', result)                        // ← is success: true?
    console.log('Session:', localStorage.getItem('session')) // ← is session saved?
      clearTimeout(wakeTimer)
      if (!result.success) {
        setError(result.error || 'Login failed. Please try again.')
      } else {
        navigate('/dashboard', { replace: true }) // ✅ replace so back button doesn't return to login
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      clearTimeout(wakeTimer)
      setLoading(false)
    }
  }


  return (
    <div className="auth-page">

      {/* Left: sign in form */}
      <main className="auth-left">
        <div className="auth-top">
          <Link to="/" className="nav-brand">
            <img src="/logo.png" alt="" className="size-10 rounded-xs max-sm:size-8" />
            <span className="nav-wordmark">Patent Gap AI</span>
          </Link>
          <Link to="/" className="auth-back">Back to site</Link>
        </div>

        <div className="auth-form">
          <h1>Welcome back</h1>
          <p className="form-note mt-3.5 mb-9 text-[17px]">Sign in to your account to continue.</p>

          {error && (
            <div className="form-error" role="alert">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                strokeLinejoin="round" className="mt-1 shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={submit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Work email</label>
              <input
                id="login-email"
                className="form-input"
                type="email"
                name="email"
                placeholder="jane@firm.com"
                value={form.email}
                onChange={handle}
                required
                disabled={loading}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <div className="flex items-baseline justify-between gap-4">
                <label className="form-label" htmlFor="login-password">Password</label>
                <a href="mailto:contact@patentgap.ai?subject=Password%20help" className="text-link text-[14px]">Forgot password?</a>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  className="form-input pr-12"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={handle}
                  required
                  disabled={loading}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  disabled={loading}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1 right-1 flex size-11 items-center justify-center text-slate hover:text-midnight"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-green w-full" disabled={loading}>
              {loading ? (
                <>
                  {loadingMessage}
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                    className="animate-spin">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                  </svg>
                </>
              ) : 'Sign in'}
            </button>
          </form>

          <p className="mt-7 border-t border-t-frame pt-6 text-sm text-slate">
            Don't have access yet? <Link to="/register" className="text-link">Register</Link>
            {' '}or <Link to="/request-demo" className="text-link">request a demo</Link>
          </p>
        </div>

        <p className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate">
          <span>© 2026 Patent Gap AI</span>
          <a href="mailto:contact@patentgap.ai" className="underline underline-offset-4">contact@patentgap.ai</a>
        </p>
      </main>

      {/* Right: what the account includes */}
      <aside className="auth-right">
        <video className="bgvid" src="/media/clip-library.mp4" poster="/media/library.jpg" autoPlay muted loop playsInline aria-hidden="true" />
        <div className="auth-shade" />
        <div className="auth-right-inner">
          <h2 className="side-title">Everything You Need for Patent Enforcement</h2>
          <p className="side-text">
            Your account gives you access to continuous monitoring, claim-level analysis, and structured findings ready for legal review.
          </p>
          <InfoList items={[
            { icon: 'grid', title: 'Patent Portfolio Dashboard', desc: 'View all monitored patents with live infringement signals and similarity scores at a glance.' },
            { icon: 'claim', title: 'Claim-Level Analysis', desc: 'Drill into individual claims to see exactly where potential infringement is occurring.' },
            { icon: 'report', title: 'Structured Findings', desc: 'Attorney-ready reports with source citations, evidence chains, and export options.' },
            { icon: 'bell', title: 'Continuous Alerts', desc: 'Get notified when new infringement signals are detected across your monitored portfolio.' },
          ]} />
        </div>
      </aside>
    </div>
  )
}
