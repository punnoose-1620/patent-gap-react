import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../../hooks/useStore'
import { useAuth } from '../../hooks/useAuth'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const hamburgerRef = useRef(null)
  const location = useLocation()
  const navigate = useNavigate()

  // ── Auth ──
  const { auth } = useStore()
  const { logout } = useAuth()

  /*const doLogout = () => {
    logout()
    navigate('/login')
    setMenuOpen(false)
  }*/

    // ✅ Fixed
const doLogout = async () => {
  await logout()        // waits for: authApi.logout() + localStorage.removeItem + dispatch(logout())
  navigate('/login')    // now runs after auth state is fully cleared
  setMenuOpen(false)
}
  

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onClick = (e) => {
      if (
        hamburgerRef.current && !hamburgerRef.current.contains(e.target) &&
        menuRef.current && !menuRef.current.contains(e.target)
      ) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [menuOpen])

  useEffect(() => {
    setMenuOpen(false)
  }, [location])

  const toggleMenu = (e) => {
    e.stopPropagation()
    setMenuOpen(o => !o)
  }

  const isHome = location.pathname === '/'

  return (
    <>
      <nav className={`nav${scrolled ? ' scrolled' : ''}`} id="siteNav">
        <Link to="/" className="nav-brand">
          <div className="nav-glyph">
            <img
              src="/logo-white.png"
              alt="Patent Gap AI"
              className="block size-12 object-contain max-sm:size-10"
            />
          </div>
          <span className="nav-wordmark">Patent Gap AI</span>
        </Link>

        <ul className="nav-links">
          {isHome ? (
            <>
              <li><a href="#opportunity">Opportunity</a></li>
              <li><a href="#how-it-works">How it works</a></li>
              <li><a href="#attorneys">Attorneys</a></li>
              <li><a href="#platform">Platform</a></li>
               <li><a href="#testimonials">Testimonials</a></li>
            </>
          ) : (
            <>
              <li><Link to="/#opportunity">Opportunity</Link></li>
              <li><Link to="/#how-it-works">How it works</Link></li>
              <li><Link to="/#attorneys">Attorneys</Link></li>
              <li><Link to="/#platform">Platform</Link></li>
               <li><a href="#testimonials">Testimonials</a></li>
            </>
          )}
        </ul>

        {/* ── Desktop Actions — auth-aware ── */}
        <div className="nav-actions">
          {auth.isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className={`nav-btn-login${location.pathname === '/dashboard' ? ' active' : ''}`}
              >
                Dashboard
              </Link>
              <Link
                to="/profile"
                className={`nav-btn-ghost${location.pathname === '/profile' ? ' active' : ''}`}
              >
                Profile
              </Link>
              <button className="nav-btn-dark" onClick={doLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-btn-login">Sign in</Link>
              <Link to="/contact" className="nav-btn-ghost">Contact us</Link>
              <Link to="/request-demo" className="nav-btn-dark">Request demo</Link>
            </>
          )}
        </div>

        <button
          ref={hamburgerRef}
          className={`nav-hamburger${menuOpen ? ' open' : ''}`}
          aria-label="Menu"
          onClick={toggleMenu}
        >
          <span /><span /><span />
        </button>
      </nav>

      {/* ── Mobile Menu — auth-aware ── */}
      <div
        ref={menuRef}
        className={`nav-mobile-menu${menuOpen ? ' visible open' : ''}`}
      >
        {isHome ? (
          <>
            <a href="#opportunity"  className="mob-link" onClick={() => setMenuOpen(false)}>Opportunity</a>
            <a href="#how-it-works" className="mob-link" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#attorneys"    className="mob-link" onClick={() => setMenuOpen(false)}>Attorneys</a>
            <a href="#platform"     className="mob-link" onClick={() => setMenuOpen(false)}>Platform</a>
            <a href="#testimonials" className="mob-link" onClick={() => setMenuOpen(false)}>Testimonials</a>
          </>
        ) : (
          <>
            <Link to="/#opportunity"  className="mob-link">Opportunity</Link>
            <Link to="/#how-it-works" className="mob-link">How it works</Link>
            <Link to="/#attorneys"    className="mob-link">Attorneys</Link>
            <Link to="/#platform"     className="mob-link">Platform</Link>
            <Link to="/#testimonials" className="mob-link">Testimonials</Link>
          </>
        )}

        <div className="mob-actions">
          {auth.isAuthenticated ? (
            <>
              <Link to="/dashboard" className="mob-ghost" onClick={() => setMenuOpen(false)}>
                Dashboard
              </Link>
              <Link to="/profile" className="mob-ghost" onClick={() => setMenuOpen(false)}>
                Profile
              </Link>
              <button className="mob-cta" onClick={doLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login"        className="mob-ghost" onClick={() => setMenuOpen(false)}>Sign in</Link>
              <Link to="/contact"      className="mob-ghost" onClick={() => setMenuOpen(false)}>Contact us</Link>
              <Link to="/request-demo" className="mob-cta"   onClick={() => setMenuOpen(false)}>Request demo</Link>
            </>
          )}
        </div>
      </div>
    </>
  )
}
