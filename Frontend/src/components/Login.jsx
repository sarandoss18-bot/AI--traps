import React, { useState } from 'react';
import { ShieldAlert, LogIn, User, ShieldCheck, UserPlus, Eye, EyeOff } from 'lucide-react';
import WorkspaceBackground from './WorkspaceBackground';

export default function Login({ onLogin, onRegister }) {
  const [role, setRole] = useState('student'); // 'student' | 'counselor'
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  
  // Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // UI States
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (role === 'student' && mode === 'register') {
      if (!name || !email || !password) {
        setError('Please fill in all registration fields.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      
      setLoading(true);
      const res = await onRegister(name, email, password);
      setLoading(false);
      if (!res.success) {
        setError(res.message || 'Registration failed.');
      }
    } else {
      // Login mode
      if (!email || !password) {
        setError('Please enter both email/username and password.');
        return;
      }
      
      setLoading(true);
      const res = await onLogin(email, password, role);
      setLoading(false);
      if (!res.success) {
        setError(res.message || 'Invalid credentials.');
      }
    }
  };

  const handleQuickAutofill = (userRole, testMode = 'login') => {
    setRole(userRole);
    setMode(testMode);
    setError('');
    
    if (userRole === 'student') {
      if (testMode === 'register') {
        setName('Ramesh Kumar');
        setEmail(`ramesh.test${Math.floor(1000 + Math.random() * 9000)}@university.edu`);
        setPassword('password123');
      } else {
        setEmail('student@example.com');
        setPassword('password123');
      }
    } else {
      setEmail('counselor');
      setPassword('password123');
    }
  };

  return (
    <div className="login-wrapper">
      <WorkspaceBackground theme="deep-space" predictions={null} />
      <div className="login-split-container">
        {/* Left Hero Section with Lottie Animation */}
        <div className="login-hero fade-in">
          <div className="hero-animation-container">
            <div className="css-book-container">
              <div className="css-book">
                <div className="book-spine"></div>
                <div className="book-cover-left"></div>
                <div className="book-page-back"></div>
                <div className="book-page-flip">
                  <div className="book-page-front">
                    <div className="page-glow"></div>
                    <span className="page-logo">A</span>
                    <span className="page-title">AI-TRAP</span>
                    <div className="page-lines">
                      <div className="page-line"></div>
                      <div className="page-line"></div>
                      <div className="page-line short"></div>
                    </div>
                  </div>
                  <div className="book-page-back-flip">
                    <span className="page-header">Diagnostics</span>
                    <div className="page-lines">
                      <div className="page-line"></div>
                      <div className="page-line"></div>
                      <div className="page-line short"></div>
                    </div>
                  </div>
                </div>
                <div className="book-page-static">
                  <span className="page-header">Assessment</span>
                  <div className="page-lines">
                    <div className="page-line"></div>
                    <div className="page-line"></div>
                    <div className="page-line short"></div>
                  </div>
                </div>
                <div className="book-cover-right"></div>
              </div>
            </div>
          </div>
          <div className="hero-text-content">
            <div className="brand-badge">
              <span className="brand-badge-logo">A</span>
              <span className="brand-badge-text">AI-Trap System</span>
            </div>
            <h1 className="hero-title">Diagnose & Overcome <br /><span className="text-gradient">AI Dependency</span></h1>
            <p className="hero-subtitle">
              A premium, data-driven diagnostic platform designed to analyze student study habits, predict academic burnout, and build customized recovery paths.
            </p>
            <div className="hero-features">
              <div className="hero-feature-item">
                <span className="feature-icon">🛡️</span>
                <div>
                  <strong>AI Dependency Predictor</strong>
                  <p>Quantify your reliance on generative tools vs. independent critical thinking.</p>
                </div>
              </div>
              <div className="hero-feature-item">
                <span className="feature-icon">⚡</span>
                <div>
                  <strong>Burnout Diagnostics</strong>
                  <p>Identify burnout risks before they impact your GPA and well-being.</p>
                </div>
              </div>
              <div className="hero-feature-item">
                <span className="feature-icon">🌱</span>
                <div>
                  <strong>Personalized Recovery Plans</strong>
                  <p>Engage in habits tracking and customized counselor intervention paths.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="login-card fade-in">
          <div className="login-header">
            <div className="brand-logo mobile-only-logo" style={{ margin: '0 auto 12px' }}>A</div>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '6px' }}>AI-Trap Diagnostics</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Student AI Dependency & Burnout Predictor</p>
          </div>

          {/* Role Selector Tabs */}
          <div className="role-tabs" style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
            <button 
              type="button" 
              className={`role-tab-btn ${role === 'student' ? 'active' : ''}`}
              onClick={() => {
                setRole('student');
                setMode('login');
                setError('');
              }}
              style={{ 
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                padding: '12px', borderRadius: '8px', border: '1px solid var(--border-glass)',
                cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', transition: 'all 0.3s ease'
              }}
            >
              <User size={16} />
              Student
            </button>
            <button 
              type="button" 
              className={`role-tab-btn ${role === 'counselor' ? 'active' : ''}`}
              onClick={() => {
                setRole('counselor');
                setMode('login');
                setError('');
              }}
              style={{ 
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                padding: '12px', borderRadius: '8px', border: '1px solid var(--border-glass)',
                cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', transition: 'all 0.3s ease'
              }}
            >
              <ShieldCheck size={16} />
              Counselor
            </button>
          </div>

          {/* Student Register/Login Sub-tabs */}
          {role === 'student' && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '20px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '10px' }}>
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                style={{
                  background: 'none', border: 'none', color: mode === 'login' ? 'var(--accent-cyan)' : 'var(--text-muted)',
                  fontWeight: mode === 'login' ? '700' : '500', fontSize: '0.9rem', cursor: 'pointer',
                  borderBottom: mode === 'login' ? '2px solid var(--accent-cyan)' : 'none', paddingBottom: '6px'
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                style={{
                  background: 'none', border: 'none', color: mode === 'register' ? 'var(--accent-cyan)' : 'var(--text-muted)',
                  fontWeight: mode === 'register' ? '700' : '500', fontSize: '0.9rem', cursor: 'pointer',
                  borderBottom: mode === 'register' ? '2px solid var(--accent-cyan)' : 'none', paddingBottom: '6px'
                }}
              >
                Create Account
              </button>
            </div>
          )}

          {error && (
            <div className="error-alert fade-in" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--accent-rose)', color: 'var(--accent-rose)', padding: '12px', borderRadius: '8px', fontSize: '0.85rem' }}>
              <ShieldAlert size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {role === 'student' && mode === 'register' && (
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  placeholder="Enter your name"
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  style={{ width: '100%' }}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">{role === 'student' ? 'Email Address' : 'Username'}</label>
              <input 
                type={role === 'student' ? 'email' : 'text'} 
                placeholder={role === 'student' ? 'you@university.edu' : 'Enter counselor username'}
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                style={{ width: '100%' }}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  placeholder="••••••••"
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  style={{ width: '100%', paddingRight: '40px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute', right: '10px', top: '12px', background: 'none',
                    border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={loading}
              style={{ 
                width: '100%', marginTop: '10px', padding: '12px',
                background: role === 'student' ? 'var(--accent-cyan)' : 'var(--accent-purple)',
                boxShadow: role === 'student' ? '0 4px 14px rgba(6, 182, 212, 0.25)' : '0 4px 14px rgba(168, 85, 247, 0.25)',
                border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
              }}
            >
              {loading ? 'Processing...' : (
                mode === 'register' ? (
                  <>Register Account <UserPlus size={16} /></>
                ) : (
                  <>Sign In <LogIn size={16} /></>
                )
              )}
            </button>
          </form>

          {/* Demo Credentials Footer */}
          <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--border-glass)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', textAlign: 'center' }}>Demo Testing Accounts:</div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => handleQuickAutofill('student', 'login')}
                style={{ flex: 1, padding: '8px', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
              >
                Demo Student Sign-in
              </button>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => handleQuickAutofill('student', 'register')}
                style={{ flex: 1, padding: '8px', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
              >
                Demo Student Register
              </button>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => handleQuickAutofill('counselor', 'login')}
                style={{ flex: 1, padding: '8px', fontSize: '0.75rem', whiteSpace: 'nowrap', width: '100%' }}
              >
                Autofill Counselor
              </button>
            </div>
            <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              Demo Passwords: <code style={{ color: 'var(--accent-cyan)' }}>password123</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
