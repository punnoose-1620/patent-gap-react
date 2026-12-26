import { useState } from 'react'
import Navbar from '../../components/layout/Navbar'
import Footer from '../../components/layout/Footer'
import PageHero from '../../components/layout/PageHero'
import InfoList from '../../components/layout/InfoList'

export default function RequestDemoPage() {
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    company: '', role: '', portfolioSize: '', useCase: '', timeline: '', timezone: '',
  })
  const [submitted, setSubmitted] = useState(false)

  const handle = e => setForm({ ...form, [e.target.name]: e.target.value })

  const submit = e => {
    e.preventDefault()
    setSubmitted(true)
  }

  return (
    <>
      <Navbar />
      <div className="page-layout">

        <PageHero
          title="Request a Demo"
          text="See Patent Gap AI's continuous monitoring platform in action with a personalised walkthrough. We'll demonstrate claim-level analysis using patents from your own portfolio."
          points={['30-minute live session', 'Your own patents', 'No commitment required']}
          video="/media/clip-invention.mp4"
          poster="/media/invention.jpg"
        />

        {/* Form Section */}
        <div className="page-form-section">
          <div>
            <div className="form-grid">

              {/* Form Card */}
              <div className="form-card">
                {submitted ? (
                  <div className="text-center py-10 px-0">
                    <div className="mx-auto mb-6 flex size-15 items-center justify-center rounded-full bg-cream-dark text-bronze-dark">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    </div>
                    <div className="inline-flex items-center gap-2 bg-press border border-edge rounded-lg py-1.5 px-3.5 mb-5">
                      <div className="badge-dot" />
                      <span className="text-xs text-navy">Request Received</span>
                    </div>
                    <h2 className="form-title">Demo Request Submitted</h2>
                    <p className="text-sm text-body font-normal leading-[1.7] mb-2 max-w-95 mx-auto mt-0 mb-6">
                      A member of our team will contact you within 1 business day to schedule your personalised demonstration.
                    </p>
                    <button className="btn-ghost text-sm" onClick={() => setSubmitted(false)}>Submit Another Request</button>
                  </div>
                ) : (
                  <form onSubmit={submit}>
                    <h2 className="form-title">Your Details</h2>
                    <p className="form-note">All fields marked with * are required.</p>

                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">First Name *</label>
                        <input className="form-input" name="firstName" placeholder="Jane" value={form.firstName} onChange={handle} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Last Name *</label>
                        <input className="form-input" name="lastName" placeholder="Doe" value={form.lastName} onChange={handle} required />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Work Email *</label>
                      <input className="form-input" type="email" name="email" placeholder="jane@firm.com" value={form.email} onChange={handle} required />
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Company / Firm *</label>
                        <input className="form-input" name="company" placeholder="Hartwell & Reid LLP" value={form.company} onChange={handle} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Your Role *</label>
                        <select className="form-input" name="role" value={form.role} onChange={handle} required>
                          <option value="" disabled>Select role</option>
                          <option>Patent Attorney</option>
                          <option>IP Counsel</option>
                          <option>Portfolio Manager</option>
                          <option>Technology Executive</option>
                          <option>Licensing Professional</option>
                          <option>Other</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Portfolio Size</label>
                        <select className="form-input" name="portfolioSize" value={form.portfolioSize} onChange={handle}>
                          <option value="" disabled>Select range</option>
                          <option>1–25 patents</option>
                          <option>26–100 patents</option>
                          <option>101–500 patents</option>
                          <option>500+ patents</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Preferred Timeline</label>
                        <select className="form-input" name="timeline" value={form.timeline} onChange={handle}>
                          <option value="" disabled>Select timeline</option>
                          <option>As soon as possible</option>
                          <option>Within 2 weeks</option>
                          <option>Within a month</option>
                          <option>Just exploring</option>
                        </select>
                      </div>
                    </div>

                    {/* Timezone — full width row */}
                    <div className="form-group">
                      <label className="form-label">Your Time Zone *</label>
                      <select className="form-input" name="timezone" value={form.timezone} onChange={handle} required>
                        <option value="" disabled>Select your time zone</option>
                        <optgroup label="Americas">
                          <option value="America/Los_Angeles">Pacific Time — US &amp; Canada (PT)</option>
                          <option value="America/Denver">Mountain Time — US &amp; Canada (MT)</option>
                          <option value="America/Chicago">Central Time — US &amp; Canada (CT)</option>
                          <option value="America/New_York">Eastern Time — US &amp; Canada (ET)</option>
                          <option value="America/Sao_Paulo">Brasília Time (BRT)</option>
                          <option value="America/Toronto">Toronto (ET)</option>
                          <option value="America/Vancouver">Vancouver (PT)</option>
                        </optgroup>
                        <optgroup label="Europe">
                          <option value="Europe/London">London (GMT/BST)</option>
                          <option value="Europe/Paris">Paris / Berlin / Amsterdam (CET)</option>
                          <option value="Europe/Stockholm">Stockholm (CET)</option>
                          <option value="Europe/Helsinki">Helsinki / Tallinn (EET)</option>
                          <option value="Europe/Moscow">Moscow (MSK)</option>
                        </optgroup>
                        <optgroup label="Asia / Pacific">
                          <option value="Asia/Dubai">Dubai (GST)</option>
                          <option value="Asia/Kolkata">India (IST)</option>
                          <option value="Asia/Singapore">Singapore / Kuala Lumpur (SGT)</option>
                          <option value="Asia/Tokyo">Tokyo / Osaka (JST)</option>
                          <option value="Asia/Seoul">Seoul (KST)</option>
                          <option value="Asia/Shanghai">Beijing / Shanghai (CST)</option>
                          <option value="Asia/Hong_Kong">Hong Kong (HKT)</option>
                          <option value="Australia/Sydney">Sydney (AEST)</option>
                          <option value="Pacific/Auckland">Auckland (NZST)</option>
                        </optgroup>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Primary Use Case</label>
                      <textarea
                        className="form-input min-h-22.5"
                        name="useCase"
                        placeholder="Describe your primary monitoring goals or enforcement use case (optional)..."
                        value={form.useCase}
                        onChange={handle}
                      />
                    </div>

                    <button type="submit" className="btn-green w-full justify-center">
                      Request My Demo
                    </button>
                    <p className="form-fine">
                      By submitting, you agree to our <a href="#" className="text-link">Privacy Policy</a>. No commitment required.
                    </p>
                  </form>
                )}
              </div>

              {/* Info Side */}
              <div>
                <h2 className="side-title">A Personalised Walkthrough</h2>
                <p className="side-text">
                  Your demo is tailored to your specific patent portfolio and enforcement context. We don't do generic product tours.
                </p>
                <InfoList items={[
                  { title: 'Share Your Context', desc: 'Tell us about your portfolio and primary monitoring goals in the form.' },
                  { title: 'We Prepare Your Demo', desc: 'Our team reviews your context and prepares a session using real or representative patents.' },
                  { title: 'Live 30-Minute Session', desc: 'See claim-level analysis, monitoring outputs, and findings in a live walkthrough.' },
                  { title: 'Q&A and Next Steps', desc: 'We answer your questions and discuss fit for your practice or portfolio.' },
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
