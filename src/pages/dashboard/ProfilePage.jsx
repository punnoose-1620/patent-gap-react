import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useAuth } from '../../hooks/useAuth';
import { useUser } from '../../hooks/useUser';
import { Save, Camera, Eye, EyeOff, User, Mail, Building2, Phone, Shield, Bell, Key, LogOut, ChevronRight } from 'lucide-react';
import DashboardSidebar from '../../components/layout/DashboardSidebar';

export default function ProfilePage() {
  const authUser   = useSelector((state) => state.auth.user);   // basic auth (email)
  //const { userProfile } = useUser(); 
  const { userProfile, loadUserProfile } = useUser();        
  
                       // ✅ full profile from API

  // ✅ Merge — prefer full profile, fall back to auth user
  const user = userProfile || authUser;
  const [photoFile, setPhotoFile]   = useState(null);
  //const [photoPreview, setPhotoPreview] = useState(user?.photo_url || null);
  const [photoPreview, setPhotoPreview] = useState(null);

  useEffect(() => {
    if (user?.photo_url) setPhotoPreview(user.photo_url);
  }, [user?.photo_url]);

    // ── Debug: print full user object whenever it changes ──
    /*useEffect(() => {
      console.log('👤 Redux auth.user:', user);
      console.log('👤 Full user details:', JSON.stringify(user, null, 2));
    }, [user]);*/
  const { logout, updateProfile, changePassword } = useAuth();

  const [activeItem,  setActiveItem]  = useState('profile');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab,   setActiveTab]   = useState('account');

  // ── Profile form — matches DB schema exactly ──
  const [profile, setProfile] = useState({
    title:         user?.title                || '',
    full_name:     user?.full_name            || '',
    email:         user?.email                || '',
    phone:         user?.phone                || '',
    company:       user?.company              || '',
    job_title:     user?.job_title            || '',
    address_line1: user?.address?.line1       || '',
    address_line2: user?.address?.line2       || '',
    city:          user?.address?.city        || '',
    state:         user?.address?.state       || '',
    postal_code:   user?.address?.postal_code || '',
    country:       user?.address?.country     || '',
  });

  // ── 5. Load profile on mount ──             
  useEffect(() => {
    if (!userProfile) loadUserProfile();  // ✅ now defined, no error
  }, []);

  // Re-sync if Redux user loads after initial render
  useEffect(() => {
    if (!user) return;
    setProfile({
      title:         user.title                || '',
      full_name:     user.full_name            || '',
      email:         user.email                || '',
      phone:         user.phone                || '',
      company:       user.company              || '',
      job_title:     user.job_title            || '',
      address_line1: user.address?.line1       || '',
      address_line2: user.address?.line2       || '',
      city:          user.address?.city        || '',
      state:         user.address?.state       || '',
      postal_code:   user.address?.postal_code || '',
      country:       user.address?.country     || '',
    });
  }, [user]);

  

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved,  setProfileSaved]  = useState(false);

  // Password form
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [showPw,    setShowPw]    = useState({ current: false, next: false, confirm: false });
  const [pwSaving,  setPwSaving]  = useState(false);
  const [pwError,   setPwError]   = useState('');
  const [pwSaved,   setPwSaved]   = useState(false);

  // Notifications
  const [notifs, setNotifs] = useState({
    highRisk:     true,
    weeklyReport: true,
    newMatches:   true,
    systemAlerts: false,
    emailDigest:  true,
  });

  // ── Helpers ──
  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.trim().split(' ').filter(Boolean);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  };

  const initials    = getInitials(profile.full_name);
  const displayName = profile.full_name || user?.email || 'Unknown User';
  const displayRole = profile.job_title || '';

  const handleProfileChange = (e) =>
    setProfile((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      let photo_base64 = null;
      if (photoFile) {
        photo_base64 = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(photoFile);
        });
      }
      const payload = {
        title:     profile.title,
        full_name: profile.full_name,
        email:     profile.email,
        phone:     profile.phone     || null,
        company:   profile.company   || null,
        job_title: profile.job_title,
        ...(photo_base64 ? { photo_url: photo_base64 } : {})  ,
        address: {
          line1:       profile.address_line1 || null,
          line2:       profile.address_line2 || null,
          city:        profile.city          || null,
          state:       profile.state         || null,
          postal_code: profile.postal_code   || null,
          country:     profile.country       || null,
        
        },
      };
      console.log('📝 Saving profile:', payload);
      await updateProfile?.(payload);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      console.error('Profile save failed:', err);
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPwError('');
    if (passwords.next !== passwords.confirm) {
      setPwError('New passwords do not match.');
      return;
    }
    if (passwords.next.length < 8) {
      setPwError('Password must be at least 8 characters.');
      return;
    }
    setPwSaving(true);
    try {
      await changePassword?.(passwords.current, passwords.next);
      setPwSaved(true);
      setPasswords({ current: '', next: '', confirm: '' });
      setTimeout(() => setPwSaved(false), 3000);
    } catch (err) {
      setPwError(err?.message || 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  const TABS = [
    { id: 'account',       label: 'Account',      icon: <User size={14} /> },
    { id: 'security',      label: 'Security',      icon: <Shield size={14} /> },
   
  ];

  return (
    <div className="dash-shell">
      <DashboardSidebar
        activeItem={activeItem}
        onItemClick={setActiveItem}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="dash-main">

        {/* ── Top Nav ── */}
        <header className="topnav">
          <div className="tn-left">
            <button className="tn-hamburger" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="12" x2="21" y2="12"/>
                <line x1="3" y1="6"  x2="21" y2="6"/>
                <line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
            <span className="tn-title">Patent Gap AI</span>
            <div className="tn-sep" />
            <span className="tn-sub">Profile</span>
          </div>

          <div className="tn-center">
            <div className="tn-search">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input placeholder="Search patents, findings..." />
            </div>
          </div>

          <div className="tn-right">
            <button className="tn-icon" aria-label="Notifications">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
            </button>
            <div className="tn-vsep" />
            <Link to="/dashboard" className="tn-btn tn-btn--home">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
              <span>Dashboard</span>
            </Link>
            <button className="tn-btn" aria-label="Log out" onClick={() => logout()}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              <span className="tn-btn-label">Log out</span>
            </button>
          </div>
        </header>

        {/* ── Content ── */}
        <div className="dash-content">

          {/* ── Page Header ── */}
          <div className="page-hd">
            <div>
              <div className="page-eyebrow">Settings</div>
              <h1 className="page-title">My profile</h1>
            </div>
          </div>

          {/* ── Profile layout ── */}
          <div className="prof-layout">

            {/* ── Left: Identity card ── */}
            <aside className="prof-aside">
              <div className="prof-avatar-wrap">
              <div className="prof-avatar">
                  <span className="prof-initials">
                    {photoPreview
                      ? <img src={photoPreview} className="w-full h-full rounded-full object-cover" />
                      : initials}
                  </span>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (!file) return;
                      if (photoPreview?.startsWith('blob:')) URL.revokeObjectURL(photoPreview);
                      setPhotoFile(file);
                      setPhotoPreview(URL.createObjectURL(file));
                    }}
                  />
                  <button
                    className="prof-avatar-btn"
                    aria-label="Change photo"
                    type="button"
                    onClick={() => document.getElementById('avatar-upload').click()}
                  >
                    <Camera size={13} />
                  </button>
                </div>
                <div className="prof-name">
                  {profile.title ? `${profile.title}. ` : ''}{displayName}
                </div>
                <div className="prof-role-tag">{displayRole}</div>
                {profile.company && (
                  <div className="prof-company">
                    <Building2 size={12} />
                    {profile.company}
                  </div>
                )}
              </div>

              {/* Quick stats */}
              <div className="prof-stats">
                {[
                  { label: 'Patents',  value: '—' },
                  { label: 'Findings', value: '—' },
                  { label: 'Reports',  value: '—' },
                ].map((s, i) => (
                  <div key={i} className="prof-stat">
                    <div className="prof-stat-val">{s.value}</div>
                    <div className="prof-stat-lbl">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Nav items */}
              <nav className="prof-nav">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    className={`prof-nav-item${activeTab === t.id ? ' active' : ''}`}
                    onClick={() => setActiveTab(t.id)}
                  >
                    <span className="prof-nav-ico">{t.icon}</span>
                    {t.label}
                    <ChevronRight size={13} className="prof-nav-arrow" />
                  </button>
                ))}
                <div className="prof-nav-sep" />
                <button className="prof-nav-item prof-nav-danger" onClick={() => logout()}>
                  <span className="prof-nav-ico"><LogOut size={14} /></span>
                  Sign out
                </button>
              </nav>
            </aside>

            {/* ── Right: Tab panels ── */}
            <div className="prof-main">

              {/* ══════════════════════════════
                  ACCOUNT TAB
              ══════════════════════════════ */}
              {activeTab === 'account' && (
                <div className="prof-panel">
                  <div className="prof-panel-hd">
                    <div className="prof-panel-ico"><User size={14} /></div>
                    <div>
                      <div className="prof-panel-eye">Personal Information</div>
                      <div className="prof-panel-title">Account details</div>
                    </div>
                  </div>

                  <form onSubmit={handleProfileSave}>

                    {/* ── Personal section ── */}
                    <div className="prof-section-hd mb-3">
                      <User size={13} /> Personal
                    </div>
                    <div className="prof-form-grid">

                      {/* Title */}
                      <div className="form-group">
                        <label className="form-label">Title</label>
                        <select
                          className="form-input"
                          name="title"
                          value={profile.title}
                          onChange={handleProfileChange}
                        >
                          <option value="">Select…</option>
                          {['Mr', 'Ms', 'Mrs', 'Dr', 'Prof', 'Esq'].map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      {/* Full Name */}
                      <div className="form-group">
                        <label className="form-label">Full Name</label>
                        <input
                          className="form-input"
                          name="full_name"
                          value={profile.full_name}
                          onChange={handleProfileChange}
                          placeholder="Jane Doe"
                        />
                      </div>

                      {/* Email */}
                      <div className="form-group prof-form-full">
                        <label className="form-label">Work Email</label>
                        <div className="relative">
                          <input
                            className="form-input pl-10"
                            name="email"
                            type="email"
                            value={profile.email}
                            onChange={handleProfileChange}
                            placeholder="jane@firm.com"
                          />
                          <Mail size={13} className="absolute left-4 top-1/2 -translate-y-1/2 text-soft" />
                        </div>
                      </div>

                      {/* Job Title */}
                      <div className="form-group">
                        <label className="form-label">Job Title</label>
                        <input
                          className="form-input"
                          name="job_title"
                          value={profile.job_title}
                          onChange={handleProfileChange}
                          placeholder="Patent Attorney"
                        />
                      </div>

                      {/* Company */}
                      <div className="form-group">
                        <label className="form-label">Company / Firm</label>
                        <div className="relative">
                          <input
                            className="form-input pl-10"
                            name="company"
                            value={profile.company}
                            onChange={handleProfileChange}
                            placeholder="Your firm name"
                          />
                          <Building2 size={13} className="absolute left-4 top-1/2 -translate-y-1/2 text-soft" />
                        </div>
                      </div>

                      {/* Phone */}
                      <div className="form-group">
                        <label className="form-label">
                          Phone <span className="text-soft font-normal">(optional)</span>
                        </label>
                        <div className="relative">
                          <input
                            className="form-input pl-10"
                            name="phone"
                            type="tel"
                            value={profile.phone}
                            onChange={handleProfileChange}
                            placeholder="+1 (555) 000-0000"
                          />
                          <Phone size={13} className="absolute left-4 top-1/2 -translate-y-1/2 text-soft" />
                        </div>
                      </div>
                    </div>

                    {/* ── Address section ── */}
                    <div className="prof-section-hd mb-3">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                        <circle cx="12" cy="10" r="3"/>
                      </svg>
                      Address&nbsp;
                      <span className="text-soft text-sm font-normal">
                        (optional)
                      </span>
                    </div>
                    <div className="prof-form-grid mb-6">

                      <div className="form-group prof-form-full">
                        <label className="form-label">Address Line 1</label>
                        <input
                          className="form-input"
                          name="address_line1"
                          value={profile.address_line1}
                          onChange={handleProfileChange}
                          placeholder="123 Main St"
                        />
                      </div>

                      <div className="form-group prof-form-full">
                        <label className="form-label">
                          Address Line 2 <span className="text-soft font-normal">(optional)</span>
                        </label>
                        <input
                          className="form-input"
                          name="address_line2"
                          value={profile.address_line2}
                          onChange={handleProfileChange}
                          placeholder="Suite 400"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">City</label>
                        <input
                          className="form-input"
                          name="city"
                          value={profile.city}
                          onChange={handleProfileChange}
                          placeholder="New York"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">State / Province</label>
                        <input
                          className="form-input"
                          name="state"
                          value={profile.state}
                          onChange={handleProfileChange}
                          placeholder="NY"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Postal Code</label>
                        <input
                          className="form-input"
                          name="postal_code"
                          value={profile.postal_code}
                          onChange={handleProfileChange}
                          placeholder="10001"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Country</label>
                        <input
                          className="form-input"
                          name="country"
                          value={profile.country}
                          onChange={handleProfileChange}
                          placeholder="United States"
                        />
                      </div>
                    </div>

                    {/* ── Save ── */}
                    <div className="prof-form-actions">
                      {profileSaved && (
                        <div className="prof-saved-badge">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                          Changes saved
                        </div>
                      )}
                      <button type="submit" className="btn-green prof-save-btn" disabled={profileSaving}>
                        {profileSaving ? (
                          <>
                            Saving...
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="animate-spin">
                              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                            </svg>
                          </>
                        ) : (
                          <>
                            <Save size={14} />
                            Save Changes
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ══════════════════════════════
                  SECURITY TAB
              ══════════════════════════════ */}
              {activeTab === 'security' && (
                <div className="prof-panel">
                  <div className="prof-panel-hd">
                    <div className="prof-panel-ico"><Shield size={14} /></div>
                    <div>
                      <div className="prof-panel-eye">Access Control</div>
                      <div className="prof-panel-title">Security settings</div>
                    </div>
                  </div>

                  {/* Password change */}
                  <div className="prof-section">
                    <div className="prof-section-hd">
                      <Key size={13} /> Change Password
                    </div>

                    {pwError && (
                      <div className="prof-error">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10"/>
                          <line x1="12" y1="8"  x2="12" y2="12"/>
                          <line x1="12" y1="16" x2="12.01" y2="16"/>
                        </svg>
                        {pwError}
                      </div>
                    )}

                    <form onSubmit={handlePasswordSave}>
                      <div className="prof-form-grid max-w-120">
                        {[
                          { key: 'current', label: 'Current Password',    placeholder: '••••••••' },
                          { key: 'next',    label: 'New Password',         placeholder: 'Min. 8 characters' },
                          { key: 'confirm', label: 'Confirm New Password', placeholder: 'Repeat new password' },
                        ].map(({ key, label, placeholder }) => (
                          <div key={key} className="form-group prof-form-full">
                            <label className="form-label">{label}</label>
                            <div className="relative">
                              <input
                                className="form-input pr-10"
                                type={showPw[key] ? 'text' : 'password'}
                                value={passwords[key]}
                                onChange={(e) => setPasswords((p) => ({ ...p, [key]: e.target.value }))}
                                placeholder={placeholder}
                                required
                              />
                              <button
                                type="button"
                                onClick={() => setShowPw((s) => ({ ...s, [key]: !s[key] }))}
                                className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-0 cursor-pointer text-soft p-0 flex"
                              >
                                {showPw[key] ? <EyeOff size={15} /> : <Eye size={15} />}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="prof-form-actions">
                        {pwSaved && (
                          <div className="prof-saved-badge">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12"/>
                            </svg>
                            Password updated
                          </div>
                        )}
                        <button type="submit" className="btn-green prof-save-btn" disabled={pwSaving}>
                          {pwSaving ? (
                            <>
                              Updating...
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="animate-spin">
                                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                              </svg>
                            </>
                          ) : (
                            <>
                              <Key size={14} /> Update Password
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Session info */}
                  <div className="prof-section mt-8">
                    <div className="prof-section-hd">
                      <Shield size={13} /> Session & Access
                    </div>
                    <div className="prof-info-list">
                      {[
                        { label: 'Account Status', value: 'Active',    badge: 'green' },
                        { label: 'Last Sign In',    value: 'Today',     badge: null },
                        { label: 'Access Level',    value: displayRole, badge: null },
                        { label: 'Encryption',      value: 'TLS 1.3',   badge: 'green' },
                        { label: 'SOC 2',           value: 'Compliant', badge: 'green' },
                      ].map((row, i) => (
                        <div key={i} className="prof-info-row">
                          <span className="prof-info-label">{row.label}</span>
                          <span className={`prof-info-val${row.badge ? ` badge-${row.badge}` : ''}`}>
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Danger zone */}
                  <div className="prof-section prof-danger-section mt-8">
                    <div className="prof-section-hd text-danger">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                        <line x1="12" y1="9"  x2="12" y2="13"/>
                        <line x1="12" y1="17" x2="12.01" y2="17"/>
                      </svg>
                      Danger Zone
                    </div>
                    <p className="text-sm text-soft mb-3.5 leading-[1.6]">
                      Permanently delete your account and all associated patent data. This action cannot be undone.
                    </p>
                    <button className="prof-danger-btn">Delete Account</button>
                  </div>
                </div>
              )}

              {/* ══════════════════════════════
                  NOTIFICATIONS TAB
              ══════════════════════════════ */}
              {activeTab === 'notifications' && (
                <div className="prof-panel">
                  <div className="prof-panel-hd">
                    <div className="prof-panel-ico"><Bell size={14} /></div>
                    <div>
                      <div className="prof-panel-eye">Alert Preferences</div>
                      <div className="prof-panel-title">Notification Settings</div>
                    </div>
                  </div>

                  <div className="prof-notif-list">
                    {[
                      { key: 'highRisk',     title: 'High Similarity Findings',  desc: 'Immediate alerts when high-similarity infringement signals are detected.' },
                      { key: 'weeklyReport', title: 'Weekly Report',        desc: 'Receive a summary of your portfolio activity every Monday.' },
                      { key: 'newMatches',   title: 'New Matches',          desc: 'Notify me when new patent matches are found for any monitored patent.' },
                      { key: 'systemAlerts', title: 'System Alerts',        desc: 'Maintenance windows, updates, and platform announcements.' },
                      { key: 'emailDigest',  title: 'Email Digest',         desc: 'Consolidated daily email with all activity from the past 24 hours.' },
                    ].map(({ key, title, desc }) => (
                      <div key={key} className="prof-notif-row">
                        <div className="prof-notif-text">
                          <div className="prof-notif-title">{title}</div>
                          <div className="prof-notif-desc">{desc}</div>
                        </div>
                        <button
                          className={`prof-toggle${notifs[key] ? ' on' : ''}`}
                          onClick={() => setNotifs((n) => ({ ...n, [key]: !n[key] }))}
                          aria-label={`Toggle ${title}`}
                          type="button"
                        >
                          <span className="prof-toggle-knob" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="prof-form-actions mt-7">
                    <button className="btn-green prof-save-btn">
                      <Save size={14} /> Save Preferences
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </main>

    </div>
  );
}