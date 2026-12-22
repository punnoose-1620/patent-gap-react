import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../../components/layout/Navbar'
import Footer from '../../components/layout/Footer'
import PageHero from '../../components/layout/PageHero'
import InfoList from '../../components/layout/InfoList'
import { useAuth } from '../../hooks/useAuth'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState('Sending...')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const navigate = useNavigate()
  const { forgotPassword } = useAuth()

  const submit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    setLoadingMessage('Sending...')

    const wakeTimer = setTimeout(() => {
      setLoadingMessage('Waking up server, please wait...')
    }, 5000)

    try {
      const result = await forgotPassword(email)
      clearTimeout(wakeTimer)
      if (!result.success) {
        setError(result.error || 'Something went wrong. Please try again.')
      } else {
        setSent(true)
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      clearTimeout(wakeTimer)
      setLoading(false)
    }
  }

  return (
    <>
      <Navbar />
      <div className="page-layout">

        <PageHero
          title="Reset your password"
          text="Enter your work email and we'll send you a secure link to regain access to your patent monitoring dashboard."
          points={['Secure reset link', 'Expires in 30 minutes', 'No data loss']}
          video="/media/clip-library.mp4"
          poster="/media/library.jpg"
        />

        {/* Form Section */}
        <div className="page-form-section">
          <div>
            <div className="form-grid">

              {/* Card */}
              <div className="form-card">

                {/* ── Success state ── */}
                {sent ? (
                  <div className="text-center px-0 pt-3 pb-2">
                    {/* Animated checkmark */}
                    <div className="size-16 rounded-full bg-cream-dark text-bronze-dark flex items-center justify-center mx-auto mt-0 mb-5.5 animate-fade-scale">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    </div>

                    <h2 className="form-title">
                      Check your inbox
                    </h2>
                    <p className="text-sm text-slate leading-[1.7] mb-1.5">
                      We sent a password reset link to
                    </p>
                    <p className="text-sm font-semibold bg-cloud rounded-xs py-1.75 px-3.5 inline-block mb-6 break-all">
                      {email}
                    </p>

                    <p className="text-sm text-slate leading-[1.65] mb-7">
                      The link expires in <strong className="text-slate">30 minutes</strong>.
                      Check your spam folder if you don't see it.
                    </p>

                    {/* Resend */}
                    <button
                      onClick={() => { setSent(false); setEmail('') }}
                      className="btn-green w-full justify-center mb-3.5"
                    >
                      Try a different email
                    </button>

                    <p className="text-xs text-slate leading-[1.6]">
                      Remembered it?{' '}
                      <Link to="/login" className="text-link">Back to sign in</Link>
                    </p>
                  </div>

                ) : (
                  /* ── Form state ── */
                  <>
                    <h2 className="form-title">
                      Forgot your password?
                    </h2>
                    <p className="form-note">
                      No worries — we'll email you a reset link right away.
                    </p>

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
                        <label className="form-label">Work Email *</label>
                        <input
                          className="form-input"
                          type="email"
                          name="email"
                          placeholder="jane@firm.com"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          required
                          disabled={loading}
                          autoComplete="email"
                        />
                      </div>

                      <button
                        type="submit"
                        className={`btn-green w-full justify-center ${loading ? 'opacity-70' : 'opacity-100'}`}
                        disabled={loading}
                      >
                        {loading ? (
                          <>
                            {loadingMessage}
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                              className="animate-spin">
                              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                            </svg>
                          </>
                        ) : (
                          <>
                            Send Reset Link
                          </>
                        )}
                      </button>

                      <p className="form-fine">
                        Remembered it?{' '}
                        <Link to="/login" className="text-link">Back to sign in</Link>
                      </p>
                    </form>
                  </>
                )}

              </div>

              {/* Info Side */}
              <div>
                <h2 className="side-title">Your Data is Always Protected</h2>
                <p className="side-text">
                  Password resets are handled with the same level of security we apply to your patent data: encrypted, time-limited, and attorney-grade.
                </p>
                <InfoList items={[
                  { icon: 'lock', title: 'Secure Reset Link', desc: 'We generate a unique, one-time link that expires in 30 minutes and can only be used once.' },
                  { icon: 'mail', title: 'TLS Encrypted Delivery', desc: 'Your reset email is sent over encrypted channels. No sensitive data is ever exposed in transit.' },
                  { icon: 'clock', title: 'Instant Access Restoration', desc: "Once reset, you're taken straight back into your patent monitoring dashboard without any friction." },
                  { icon: 'shield', title: 'No Data Impact', desc: 'Resetting your password never affects your portfolio data, findings, or monitoring settings.' },
                ]} />
              </div>

            </div>
          </div>
        </div>
      </div>


      <Footer />
    </>
  )
}
