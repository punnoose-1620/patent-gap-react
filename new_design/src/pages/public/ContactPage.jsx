import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../../components/layout/Navbar'
import Footer from '../../components/layout/Footer'
import PageHero from '../../components/layout/PageHero'
import InfoList from '../../components/layout/InfoList'

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', company: '', subject: '', message: '' })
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
          title="Contact Us"
          text="Whether you have questions about our platform, want to explore a partnership, or need more information about how Patent Gap AI can support your IP practice, we'd love to hear from you."
          video="/media/clip-desk.mp4"
          poster="/media/desk.jpg"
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
                    <h2 className="form-title">Message Sent</h2>
                    <p className="text-sm text-body font-normal leading-[1.7] mb-7">Thank you for reaching out. We'll be in touch within 1–2 business days.</p>
                    <button className="btn-green text-sm py-2.5 px-5.5" onClick={() => setSubmitted(false)}>Send Another Message</button>
                  </div>
                ) : (
                  <form onSubmit={submit}>
                    <h2 className="form-title">Send a Message</h2>
                    <p className="form-note">We respond within 1–2 business days.</p>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">First Name</label>
                        <input className="form-input" name="name" placeholder="Jane" value={form.name} onChange={handle} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Work Email</label>
                        <input className="form-input" type="email" name="email" placeholder="jane@firm.com" value={form.email} onChange={handle} required />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Company / Firm</label>
                      <input className="form-input" name="company" placeholder="Hartwell & Reid LLP" value={form.company} onChange={handle} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Subject</label>
                      <select className="form-input" name="subject" value={form.subject} onChange={handle} required>
                        <option value="" disabled>Select a topic</option>
                        <option value="demo">Request a Demo</option>
                        <option value="partnership">Partnership Inquiry</option>
                        <option value="pricing">Pricing & Plans</option>
                        <option value="technical">Technical Question</option>
                        <option value="press">Press / Media</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Message</label>
                      <textarea className="form-input" name="message" placeholder="Tell us about your patent portfolio and monitoring needs..." value={form.message} onChange={handle} required />
                    </div>
                    <button type="submit" className="btn-green w-full justify-center mt-2">
                      Send Message
                    </button>
                  </form>
                )}
              </div>

              {/* Info Side */}
              <div>
                <h2 className="side-title">We're Here to Help</h2>
                <p className="side-text">
                  Our team includes patent attorneys, IP professionals, and engineers. We understand the nuance of your work.
                </p>
                <InfoList items={[
                  { icon: 'mail', title: 'Email', desc: <><a href="mailto:contact@patentgap.ai" className="text-link">contact@patentgap.ai</a>. We respond within 1–2 business days.</> },
                  { icon: 'pin', title: 'Offices', desc: 'San Francisco, CA and Stockholm, Sweden. Available globally for remote engagements.' },
                  { icon: 'screen', title: 'Request a Demo', desc: <>Want to see the platform in action? <Link to="/request-demo" className="text-link">Schedule a live demo</Link> with our team.</> },
                  { icon: 'clock', title: 'Response Time', desc: 'We aim to respond to all inquiries within 1–2 business days. Urgent matters are typically addressed same-day.' },
                  { icon: 'linkedin', title: 'LinkedIn', desc: <>Follow us for updates, insights, and IP industry news. <a href="https://www.linkedin.com/company/patent-gap-ai" target="_blank" rel="noopener noreferrer" className="text-link">Patent Gap AI on LinkedIn</a></> },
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
