import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, BrainCircuit, HeartPulse, Bell, Users, Brain, LogOut, History as HistoryIcon, Palette
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import PredictorForm from './components/PredictorForm';
import ResultsDisplay from './components/ResultsDisplay';
import RecoveryPlan from './components/RecoveryPlan';
import AlertCenter from './components/AlertCenter';
import CounselorPanel from './components/CounselorPanel';
import Login from './components/Login';
import History from './components/History';
import WorkspaceBackground from './components/WorkspaceBackground';
import './App.css';

const BACKEND_URL = 'http://127.0.0.1:8000';

export default function App() {
  // Theme State & Synchronization
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('ai_trap_theme') || 'deep-space';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ai_trap_theme', theme);
  }, [theme]);

  // Authentication State
  const [user, setUser] = useState(() => {
    const cached = sessionStorage.getItem('ai_trap_user');
    return cached ? JSON.parse(cached) : null;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [predictions, setPredictions] = useState(null);
  
  // Keep form data saved if they go back and forth
  const [inputs, setInputs] = useState({
    Age: 20,
    Gender: 'Male',
    Field_of_Study: 'Computer Science',
    Study_Hours_Per_Day: 4.0,
    AI_Usage_Hours_Per_Day: 2.0,
    AI_Purpose: 'Research',
    AI_Dependency_Score: 40,
    Task_Complexity_Delegated: 30,
    Self_Reported_Learning_Rate: 7,
    Cognitive_Effort_Score: 7,
    Burnout_Symptom_Frequency: 'Sometimes',
    Sleep_Hours_Per_Night: 7,
    Academic_Performance_GPA: 3.2,
    GPA_Scale: 4
  });

  // Log of counselor submissions (fetched from SQLite database via Flask)
  const [submissions, setSubmissions] = useState([]);

  const fetchSubmissions = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/submissions`);
      if (res.ok) {
        const data = await res.json();
        const mappedData = data.map(sub => ({
          ...sub,
          aiType: sub.aiType || sub.AI_Usage_Type || 'Dependent',
          burnout: sub.burnout || sub.Burnout_Risk_Level || 'High',
          career: sub.career || sub.Career_Risk_Level || 'High'
        }));
        setSubmissions(mappedData);
      }
    } catch (err) {
      console.error("Failed to fetch submissions from database:", err);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  // Refresh database submissions when counselor-related tabs are activated
  useEffect(() => {
    if (activeTab === 'counselor' || activeTab === 'dashboard') {
      fetchSubmissions();
    }
  }, [activeTab]);

  const fetchLatestStudentResult = async (studentId) => {
    if (!studentId) return;
    try {
      const res = await fetch(`${BACKEND_URL}/history/${studentId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.history && data.history.length > 0) {
          const latest = data.history[0];
          setInputs(latest.inputs);
          setPredictions(latest.predictions);
        }
      }
    } catch (err) {
      console.warn("Failed to fetch latest student results for session:", err);
    }
  };

  // Set default tab based on user role when user changes
  useEffect(() => {
    if (user) {
      if (user.role === 'counselor') {
        setActiveTab('dashboard');
      } else {
        setActiveTab('predictor');
        fetchLatestStudentResult(user.student_id);
      }
    }
  }, [user]);

  const handleLogin = async (username, password, role) => {
    if (role === 'counselor') {
      // Counselor local credentials check
      if (username === 'counselor' && password === 'password123') {
        const u = { username: 'Counselor', role: 'counselor' };
        setUser(u);
        sessionStorage.setItem('ai_trap_user', JSON.stringify(u));
        return { success: true };
      }
      return { success: false, message: 'Invalid counselor credentials.' };
    }

    // Student database check
    try {
      const res = await fetch(`${BACKEND_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: username, password })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const u = { 
          username: data.name, 
          email: data.email, 
          role: 'student', 
          student_id: data.student_id 
        };
        setUser(u);
        sessionStorage.setItem('ai_trap_user', JSON.stringify(u));
        return { success: true };
      } else {
        return { success: false, message: data.message || 'Invalid email or password.' };
      }
    } catch (err) {
      console.error(err);
      return { success: false, message: 'Connection to authentication server failed.' };
    }
  };

  const handleRegister = async (name, email, password) => {
    try {
      const res = await fetch(`${BACKEND_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        // Log them in immediately upon successful registration
        const u = { 
          username: data.name, 
          email: email, 
          role: 'student', 
          student_id: data.student_id 
        };
        setUser(u);
        sessionStorage.setItem('ai_trap_user', JSON.stringify(u));
        return { success: true };
      } else {
        return { success: false, message: data.message || 'Registration failed.' };
      }
    } catch (err) {
      console.error(err);
      return { success: false, message: 'Connection to authentication server failed.' };
    }
  };

  const handleLogout = () => {
    setUser(null);
    setPredictions(null);
    sessionStorage.removeItem('ai_trap_user');
  };

  const handleSelectResult = (item, tabOverride = null) => {
    if (item) {
      setInputs(item.inputs);
      setPredictions(item.predictions);
      setActiveTab('predictor');
    } else if (tabOverride) {
      setActiveTab(tabOverride);
    }
  };

  const handleFormSubmit = async (formData) => {
    setInputs(formData);
    try {
      const res = await fetch(`${BACKEND_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          student_id: user?.student_id,
          name: user?.username,
          email: user?.email
        })
      });
      if (!res.ok) throw new Error('Prediction API failure');
      
      const data = await res.json();
      if (data.success) {
        const mappedPredictions = {
          AI_Usage_Type: data.dependency_type,
          Burnout_Risk_Level: data.burnout_risk,
          Career_Risk_Level: String(data.career_risk),
          Risk_Factors: data.Risk_Factors,
          id: data.id
        };
        setPredictions(mappedPredictions);
      } else {
        throw new Error(data.message || 'Failed to process outcomes');
      }
    } catch (err) {
      console.warn("API offline, calculating predictions via local fallback engine...", err);
      const mockPredictions = calculateLocalPredictions(formData);
      setPredictions(mockPredictions);
    }
  };

  // Local predictive rules matching ML dataset weights
  const calculateLocalPredictions = (data) => {
    let aiType = 'Smart User';
    if (data.AI_Purpose === 'None' || data.AI_Usage_Hours_Per_Day < 0.5) {
      aiType = 'Non-User';
    } else if (data.AI_Dependency_Score > 65 || data.Task_Complexity_Delegated > 60) {
      aiType = 'Dependent';
    }

    let burnout = 'Low';
    let burnoutScore = 0;
    if (data.Burnout_Symptom_Frequency === 'Always') burnoutScore += 4;
    else if (data.Burnout_Symptom_Frequency === 'Frequently') burnoutScore += 3;
    else if (data.Burnout_Symptom_Frequency === 'Sometimes') burnoutScore += 2;
    else if (data.Burnout_Symptom_Frequency === 'Rarely') burnoutScore += 1;
    if (data.Sleep_Hours_Per_Night <= 5) burnoutScore += 2;
    if (data.Study_Hours_Per_Day > 7.0) burnoutScore += 1;
    
    if (burnoutScore >= 4) burnout = 'High';
    else if (burnoutScore >= 2) burnout = 'Medium';

    let career = 'Low';
    let careerScore = 0;
    if (data.AI_Dependency_Score > 75) careerScore += 3;
    if (data.Cognitive_Effort_Score < 4) careerScore += 3;
    if (data.Self_Reported_Learning_Rate < 4) careerScore += 3;
    if (data.Academic_Performance_GPA < 2.5) careerScore += 2;
    
    if (careerScore >= 6) career = 'High';
    else if (careerScore >= 3) career = 'Medium';

    const factors = [];
    if (data.AI_Dependency_Score > 70) {
      factors.push("High overall dependency on AI engines reduces independent retention.");
    }
    if (data.Task_Complexity_Delegated > 60) {
      factors.push("Outsourcing complex problem solving restricts synaptic pathway development for critical thinking.");
    }
    if (data.Cognitive_Effort_Score < 4) {
      factors.push("Under-thinking: Low cognitive engagement during learning leads to weak conceptual neural mapping.");
    }
    if (data.Sleep_Hours_Per_Night < 6) {
      factors.push("Inadequate sleep impairs memory consolidation and accelerates physical burnout.");
    }
    
    if (factors.length === 0) factors.push("Optimal balance of study hours, cognitive stimulation, and sleep.");

    return {
      AI_Usage_Type: aiType,
      Burnout_Risk_Level: burnout,
      Career_Risk_Level: career,
      Risk_Factors: factors
    };
  };

  const handleReset = () => {
    setPredictions(null);
  };

  const handleRegisterSubmission = async (name, email, phone, activity) => {
    const record = {
      name,
      email,
      phone,
      aiType: predictions?.AI_Usage_Type || 'Dependent',
      burnout: predictions?.Burnout_Risk_Level || 'High',
      career: predictions?.Career_Risk_Level || 'High',
      activity,
      timestamp: new Date().toLocaleString(),
      ...inputs
    };
    
    try {
      const res = await fetch(`${BACKEND_URL}/api/submissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      });
      if (res.ok) {
        fetchSubmissions();
      } else {
        console.error("Failed to save submission to database");
      }
    } catch (err) {
      console.error("Error saving submission:", err);
      // Local fallback in case backend is unreachable
      const fallbackRecord = { ...record, id: Date.now() };
      setSubmissions(prev => [fallbackRecord, ...prev]);
    }
  };

  const handleClearSubmissions = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/submissions`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setSubmissions([]);
      } else {
        console.error("Failed to clear submissions from database");
      }
    } catch (err) {
      console.error("Error clearing submissions:", err);
      setSubmissions([]);
    }
  };

  // If not logged in, render the login view
  if (!user) {
    return <Login onLogin={handleLogin} onRegister={handleRegister} />;
  }

  const isCounselor = user.role === 'counselor';

  return (
    <div className="app-container">
      <WorkspaceBackground theme={theme} predictions={predictions} />
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="brand-section">
          <div className="brand-logo">A</div>
          <span className="brand-name">AI-Trap Monitor</span>
        </div>

        <nav style={{ flexGrow: 1 }}>
          <ul className="sidebar-menu">
            <li className="menu-item">
              <button 
                className={`menu-link ${activeTab === 'dashboard' ? 'active' : ''}`}
                onClick={() => setActiveTab('dashboard')}
              >
                <LayoutDashboard size={18} />
                Dashboard
              </button>
            </li>
            <li className="menu-item">
              <button 
                className={`menu-link ${activeTab === 'predictor' ? 'active' : ''}`}
                onClick={() => setActiveTab('predictor')}
              >
                <BrainCircuit size={18} />
                Diagnostics
              </button>
            </li>
            <li className="menu-item">
              <button 
                className={`menu-link ${activeTab === 'recovery' ? 'active' : ''}`}
                onClick={() => setActiveTab('recovery')}
              >
                <HeartPulse size={18} />
                Recovery Plan
              </button>
            </li>
            <li className="menu-item">
              <button 
                className={`menu-link ${activeTab === 'alerts' ? 'active' : ''}`}
                onClick={() => setActiveTab('alerts')}
              >
                <Bell size={18} />
                Alert Center
              </button>
            </li>
            {!isCounselor && (
              <li className="menu-item">
                <button 
                  className={`menu-link ${activeTab === 'history' ? 'active' : ''}`}
                  onClick={() => setActiveTab('history')}
                >
                  <HistoryIcon size={18} />
                  My History
                </button>
              </li>
            )}
            {isCounselor && (
              <li className="menu-item">
                <button 
                  className={`menu-link ${activeTab === 'counselor' ? 'active' : ''}`}
                  onClick={() => setActiveTab('counselor')}
                >
                  <Users size={18} />
                  Counselor Panel
                </button>
              </li>
            )}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="theme-switcher-container">
            <div className="theme-switcher-header">
              <Palette size={14} style={{ color: 'var(--primary)' }} />
              <span className="theme-switcher-title">Theme Mode</span>
            </div>
            <div className="theme-options">
              {[
                { id: 'deep-space', label: 'Deep Space', color: '#6366F1' },
                { id: 'cyberpunk', label: 'Cyberpunk', color: '#EC4899' },
                { id: 'aurora', label: 'Aurora', color: '#059669' },
                { id: 'sunset', label: 'Sunset', color: '#EA580C' },
                { id: 'workspace-light', label: 'Workspace Light', color: '#FFFFFF' }
              ].map(t => (
                <button
                  key={t.id}
                  className={`theme-dot ${theme === t.id ? 'active' : ''}`}
                  style={{ 
                    '--theme-color': t.color,
                    border: t.id === 'workspace-light' ? (theme === 'workspace-light' ? '1px solid rgba(0,0,0,0.2)' : '1px solid rgba(255,255,255,0.4)') : 'none'
                  }}
                  onClick={() => setTheme(t.id)}
                  title={`${t.label} Theme`}
                  aria-label={`Switch to ${t.label} theme`}
                />
              ))}
            </div>
          </div>
          <div className="footer-info" style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'stretch', width: '100%', marginTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div className="footer-avatar">{user.username[0].toUpperCase()}</div>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'capitalize' }}>{user.username}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{user.role} View</div>
              </div>
            </div>
            <button 
              className="btn btn-secondary" 
              style={{ 
                width: '100%', padding: '8px 12px', fontSize: '0.8rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' 
              }} 
              onClick={handleLogout}
            >
              <LogOut size={12} /> Log Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        {activeTab === 'dashboard' && (
          <Dashboard backendUrl={BACKEND_URL} />
        )}

        {activeTab === 'predictor' && (
          <div className="predictor-container">
            {predictions === null ? (
              <PredictorForm onSubmit={handleFormSubmit} initialData={inputs} />
            ) : (
              <ResultsDisplay 
                predictions={predictions} 
                onReset={handleReset}
                onViewRecovery={() => setActiveTab('recovery')}
                onViewAlerts={() => setActiveTab('alerts')}
                inputs={inputs}
                backendUrl={BACKEND_URL}
                user={user}
              />
            )}
          </div>
        )}

        {activeTab === 'recovery' && (
          predictions !== null ? (
            <RecoveryPlan predictions={predictions} user={user} backendUrl={BACKEND_URL} />
          ) : (
            <div className="glass-card text-center" style={{ padding: '40px', maxWidth: '600px', margin: '10vh auto', textAlign: 'center' }}>
              <Brain size={48} className="float" style={{ color: 'var(--accent-purple)', margin: '0 auto 20px' }} />
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>Recovery Plan Locked</h3>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                Complete the diagnostic assessment form to unlock your tailored 30-day cognitive recovery plan.
              </p>
              <button className="btn btn-primary" onClick={() => setActiveTab('predictor')}>
                Take Assessment
              </button>
            </div>
          )
        )}

        {activeTab === 'alerts' && (
          predictions !== null ? (
            <AlertCenter 
              backendUrl={BACKEND_URL} 
              inputs={inputs} 
              predictions={predictions} 
              onRegisterSubmission={handleRegisterSubmission}
              user={user}
            />
          ) : (
            <div className="glass-card text-center" style={{ padding: '40px', maxWidth: '600px', margin: '10vh auto', textAlign: 'center' }}>
              <Bell size={48} className="float" style={{ color: 'var(--accent-cyan)', margin: '0 auto 20px' }} />
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>Alert Center Locked</h3>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                You must complete the diagnostic assessment first to generate reports and send mobile/email alerts.
              </p>
              <button className="btn btn-primary" onClick={() => setActiveTab('predictor')}>
                Take Assessment
              </button>
            </div>
          )
        )}

        {activeTab === 'counselor' && isCounselor && (
          <CounselorPanel 
            backendUrl={BACKEND_URL} 
            submissions={submissions}
            onClearSubmissions={handleClearSubmissions}
            onUploadSuccess={fetchSubmissions}
          />
        )}

        {activeTab === 'history' && !isCounselor && (
          <History 
            backendUrl={BACKEND_URL} 
            studentId={user.student_id} 
            onSelectResult={handleSelectResult} 
          />
        )}
      </main>
    </div>
  );
}
