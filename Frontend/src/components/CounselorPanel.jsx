import React, { useState, useEffect } from 'react';
import { Download, Users, FileSpreadsheet, ShieldAlert, HeartHandshake, Search, Upload, Key, Save } from 'lucide-react';

export default function CounselorPanel({ backendUrl, submissions, onClearSubmissions, onUploadSuccess }) {
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);

  const [showSettings, setShowSettings] = useState(false);
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpSender, setSmtpSender] = useState('');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPassword, setSmtpPassword] = useState('');
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState(null);

  // Table Filters State
  const [filterField, setFilterField] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterGpaMin, setFilterGpaMin] = useState(0.0);
  const [filterGpaMax, setFilterGpaMax] = useState(4.0);

  // Intervention modal states
  const [editingSub, setEditingSub] = useState(null);
  const [notesInput, setNotesInput] = useState('');
  const [statusInput, setStatusInput] = useState('No Action');
  const [savingIntervention, setSavingIntervention] = useState(false);
  const [interventionStatus, setInterventionStatus] = useState(null);

  const openInterventionModal = (sub) => {
    setEditingSub(sub);
    setNotesInput(sub.intervention_notes || '');
    setStatusInput(sub.status || 'No Action');
    setInterventionStatus(null);
  };

  useEffect(() => {
    const fetchSettings = async () => {
      setLoadingSettings(true);
      try {
        const res = await fetch(`${backendUrl}/api/settings`);
        if (res.ok) {
          const data = await res.json();
          setSmtpHost(data.SMTP_HOST || '');
          setSmtpPort(data.SMTP_PORT || '587');
          setSmtpSender(data.SMTP_SENDER || '');
          setSmtpUser(data.SMTP_USER || '');
          setSmtpPassword(data.SMTP_PASSWORD || '');
        }
      } catch (err) {
        console.error('Failed to load system settings:', err);
      } finally {
        setLoadingSettings(false);
      }
    };
    fetchSettings();
  }, [backendUrl]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsStatus(null);
    try {
      const res = await fetch(`${backendUrl}/api/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          SMTP_HOST: smtpHost,
          SMTP_PORT: smtpPort,
          SMTP_SENDER: smtpSender,
          SMTP_USER: smtpUser,
          SMTP_PASSWORD: smtpPassword
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSettingsStatus({
          type: 'success',
          message: data.message || 'Settings saved successfully'
        });
        if (smtpPassword && smtpPassword !== '••••••••') setSmtpPassword('••••••••');
      } else {
        setSettingsStatus({
          type: 'error',
          message: data.error || 'Failed to save settings'
        });
      }
    } catch (err) {
      console.error(err);
      setSettingsStatus({
        type: 'error',
        message: 'Network Error: Could not save credentials'
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setUploadStatus(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${backendUrl}/api/submissions/upload`, {
        method: 'POST',
        body: formData
      });

      const result = await res.json();

      if (res.ok) {
        setUploadStatus({
          type: 'success',
          message: result.message || 'Imported submissions successfully'
        });
        if (onUploadSuccess) {
          onUploadSuccess();
        }
      } else {
        setUploadStatus({
          type: 'error',
          message: result.error || 'Failed to upload CSV file'
        });
      }
    } catch (err) {
      setUploadStatus({
        type: 'error',
        message: 'Network Error: Could not reach the server'
      });
      console.error(err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDownloadDataset = () => {
    // Redirect browser to download endpoint
    window.open(`${backendUrl}/api/dataset`, '_blank');
  };

  const filteredSubmissions = submissions.filter(sub => {
    const name = sub.name || '';
    const email = sub.email || '';
    const aiType = sub.aiType || sub.AI_Usage_Type || '';
    
    const searchMatch = name.toLowerCase().includes(search.toLowerCase()) ||
                        email.toLowerCase().includes(search.toLowerCase()) ||
                        aiType.toLowerCase().includes(search.toLowerCase());
                        
    const fieldMatch = filterField === 'All' || (sub.Field_of_Study && sub.Field_of_Study.toLowerCase() === filterField.toLowerCase());
    
    const status = sub.status || 'No Action';
    const statusMatch = filterStatus === 'All' || status.toLowerCase() === filterStatus.toLowerCase();
    
    let gpa = sub.Academic_Performance_GPA !== undefined && sub.Academic_Performance_GPA !== null ? sub.Academic_Performance_GPA : 3.0;
    if (gpa > 4.0) {
      gpa = gpa * 0.4;
    }
    const gpaMatch = gpa >= filterGpaMin && gpa <= filterGpaMax;
    
    return searchMatch && fieldMatch && statusMatch && gpaMatch;
  });

  const totalSubmissions = submissions.length;
  const dependentCount = submissions.filter(s => s.aiType === 'Dependent').length;
  const highBurnoutCount = submissions.filter(s => s.burnout === 'High').length;

  return (
    <div className="fade-in">
      <div className="content-header">
        <h1 className="content-title">Counselor & Faculty Panel</h1>
        <p className="content-subtitle">Review local diagnostic histories and retrieve aggregated research datasets</p>
      </div>

      {/* Counselor Insights Grid */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="glass-card stat-card" style={{ padding: '16px 20px' }}>
          <div className="stat-info">
            <span className="stat-label">Registry Count</span>
            <span className="stat-value">{totalSubmissions}</span>
          </div>
          <div className="stat-icon cyan" style={{ width: '40px', height: '40px' }}>
            <Users size={20} />
          </div>
        </div>

        <div className="glass-card stat-card" style={{ padding: '16px 20px' }}>
          <div className="stat-info">
            <span className="stat-label">Identified Dependents</span>
            <span className="stat-value" style={{ color: 'var(--accent-rose)' }}>{dependentCount}</span>
          </div>
          <div className="stat-icon rose" style={{ width: '40px', height: '40px' }}>
            <ShieldAlert size={20} />
          </div>
        </div>

        <div className="glass-card stat-card" style={{ padding: '16px 20px' }}>
          <div className="stat-info">
            <span className="stat-label">High Burnout cases</span>
            <span className="stat-value" style={{ color: 'var(--accent-purple)' }}>{highBurnoutCount}</span>
          </div>
          <div className="stat-icon purple" style={{ width: '40px', height: '40px' }}>
            <HeartHandshake size={20} />
          </div>
        </div>
      </div>

      {/* Dataset Downloader */}
      <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileSpreadsheet size={18} className="badge-cyan" style={{ border: 'none', background: 'none' }} />
            Download Complete Research Dataset
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>Retrieve the combined 500-row synthetic ML study dataset for external spreadsheet analysis</p>
        </div>
        <button 
          className="btn btn-primary" style={{ background: 'var(--accent-cyan)', boxShadow: '0 4px 14px rgba(6, 182, 212, 0.25)' }}
          onClick={handleDownloadDataset}
        >
          <Download size={16} /> Download Dataset CSV
        </button>
      </div>

      {/* CSV Uploader */}
      <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Upload size={18} className="badge-cyan" style={{ border: 'none', background: 'none', padding: 0 }} />
            Import Sample CSV Data
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
            Upload a student AI dependency dataset (.csv) to batch insert rows directly into the database
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <input 
            type="file" 
            accept=".csv" 
            id="csv-file-upload" 
            style={{ display: 'none' }} 
            onChange={handleCsvUpload}
            disabled={uploading}
          />
          <label 
            htmlFor="csv-file-upload" 
            className="btn btn-primary" 
            style={{ 
              background: 'var(--accent-purple)', 
              boxShadow: '0 4px 14px rgba(168, 85, 247, 0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              margin: 0
            }}
          >
            <Upload size={16} /> {uploading ? 'Uploading...' : 'Choose CSV File'}
          </label>
        </div>
      </div>

      {uploadStatus && (
        <div className="glass-card fade-in" style={{ 
          padding: '12px 20px', 
          marginBottom: '24px', 
          borderLeft: uploadStatus.type === 'error' ? '4px solid var(--accent-rose)' : '4px solid var(--accent-green)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {uploadStatus.message}
          </span>
          <button 
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem' }}
            onClick={() => setUploadStatus(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* System Credentials & API Settings */}
      <div className="glass-card" style={{ marginBottom: '24px', padding: '20px 24px' }}>
        <button 
          onClick={() => setShowSettings(!showSettings)}
          style={{ 
            background: 'none', 
            border: 'none', 
            width: '100%', 
            textAlign: 'left', 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            padding: 0,
            cursor: 'pointer',
            color: 'var(--text-primary)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Key size={18} className="badge-purple" style={{ border: 'none', background: 'none', padding: 0 }} />
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>System Credentials & API Settings</h4>
          </div>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {showSettings ? '▲ Hide Settings' : '▼ Manage SMTP & Twilio Keys'}
          </span>
        </button>
        
        {showSettings && (
          <form onSubmit={handleSaveSettings} className="fade-in" style={{ marginTop: '20px', borderTop: '1px solid var(--border-glass)', paddingTop: '20px' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              Configure live credentials to enable actual automated dispatching. If left empty, system runs in simulated Sandbox mode.
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', maxWidth: '500px', gap: '20px', marginBottom: '20px' }}>
              {/* SMTP Column */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h5 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '4px' }}>Email (SMTP) Settings</h5>
                
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>SMTP Host</label>
                  <input 
                    type="text" placeholder="e.g. smtp.gmail.com" 
                    value={smtpHost} onChange={e => setSmtpHost(e.target.value)} 
                    style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>SMTP Port</label>
                  <input 
                    type="text" placeholder="e.g. 587" 
                    value={smtpPort} onChange={e => setSmtpPort(e.target.value)} 
                    style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>SMTP Sender Email (From Address)</label>
                  <input 
                    type="email" placeholder="e.g. alerts@yourdomain.com" 
                    value={smtpSender} onChange={e => setSmtpSender(e.target.value)} 
                    style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>SMTP User (Username)</label>
                  <input 
                    type="text" placeholder="e.g. username@yourdomain.com" 
                    value={smtpUser} onChange={e => setSmtpUser(e.target.value)} 
                    style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>SMTP Password / App Password</label>
                  <input 
                    type="password" placeholder="SMTP password" 
                    value={smtpPassword} onChange={e => setSmtpPassword(e.target.value)} 
                    style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  />
                </div>
              </div>
            </div>

            {settingsStatus && (
              <div style={{ 
                padding: '10px 16px', 
                borderRadius: '6px', 
                marginBottom: '16px', 
                fontSize: '0.85rem',
                borderLeft: settingsStatus.type === 'error' ? '3px solid var(--accent-rose)' : '3px solid var(--accent-green)',
                background: settingsStatus.type === 'error' ? 'rgba(244, 63, 94, 0.05)' : 'rgba(16, 185, 129, 0.05)',
                color: 'var(--text-primary)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span>{settingsStatus.message}</span>
                <button 
                  type="button"
                  onClick={() => setSettingsStatus(null)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}
                >
                  Dismiss
                </button>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={savingSettings}
                style={{ 
                  background: 'var(--accent-purple)', 
                  boxShadow: '0 4px 14px rgba(168, 85, 247, 0.25)',
                  fontSize: '0.85rem',
                  padding: '8px 16px',
                  height: 'auto'
                }}
              >
                <Save size={14} /> {savingSettings ? 'Saving Settings...' : 'Save System Settings'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Submissions Registry */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Recent Local Submissions</h3>
          
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {/* Search */}
            <div style={{ position: 'relative', width: '220px' }}>
              <input 
                type="text" placeholder="Search registry..." 
                value={search} onChange={e => setSearch(e.target.value)} 
                style={{ padding: '8px 12px 8px 32px', fontSize: '0.85rem' }}
              />
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
            </div>

            {submissions.length > 0 && (
              <button 
                className="btn btn-secondary" 
                style={{ padding: '8px 14px', fontSize: '0.85rem' }}
                onClick={onClearSubmissions}
              >
                Clear History
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Filters Bar */}
        <div style={{ display: 'flex', gap: '20px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px' }}>
          {/* Field Filter */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '160px' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Filter Department</label>
            <select 
              value={filterField} 
              onChange={e => setFilterField(e.target.value)}
              style={{ background: 'rgba(255,255,255,0.02)', color: 'var(--text-primary)', border: '1px solid var(--border-glass)', borderRadius: '8px', padding: '6px 10px', fontSize: '0.8rem', outline: 'none' }}
            >
              <option value="All" style={{ background: 'var(--bg-sidebar)' }}>All Fields</option>
              <option value="Computer Science" style={{ background: 'var(--bg-sidebar)' }}>Computer Science</option>
              <option value="Engineering" style={{ background: 'var(--bg-sidebar)' }}>Engineering</option>
              <option value="Business" style={{ background: 'var(--bg-sidebar)' }}>Business</option>
              <option value="Sciences" style={{ background: 'var(--bg-sidebar)' }}>Sciences</option>
              <option value="Arts" style={{ background: 'var(--bg-sidebar)' }}>Arts</option>
              <option value="Medical" style={{ background: 'var(--bg-sidebar)' }}>Medical</option>
            </select>
          </div>

          {/* Status Filter */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '160px' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Intervention Status</label>
            <select 
              value={filterStatus} 
              onChange={e => setFilterStatus(e.target.value)}
              style={{ background: 'rgba(255,255,255,0.02)', color: 'var(--text-primary)', border: '1px solid var(--border-glass)', borderRadius: '8px', padding: '6px 10px', fontSize: '0.8rem', outline: 'none' }}
            >
              <option value="All" style={{ background: 'var(--bg-sidebar)' }}>All Statuses</option>
              <option value="No Action" style={{ background: 'var(--bg-sidebar)' }}>No Action</option>
              <option value="Under Recovery" style={{ background: 'var(--bg-sidebar)' }}>Under Recovery</option>
              <option value="Resolved" style={{ background: 'var(--bg-sidebar)' }}>Resolved</option>
            </select>
          </div>

          {/* GPA Range Slider */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flexGrow: 1, minWidth: '220px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>GPA Range Filter</label>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>{filterGpaMin.toFixed(1)} - {filterGpaMax.toFixed(1)}</span>
            </div>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Min</span>
              <input 
                type="range" min="0.0" max="4.0" step="0.1" value={filterGpaMin} 
                onChange={e => setFilterGpaMin(Math.min(parseFloat(e.target.value), filterGpaMax))}
                className="range-slider" style={{ height: '3px', flexGrow: 1, margin: 0 }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Max</span>
              <input 
                type="range" min="0.0" max="4.0" step="0.1" value={filterGpaMax} 
                onChange={e => setFilterGpaMax(Math.max(parseFloat(e.target.value), filterGpaMin))}
                className="range-slider" style={{ height: '3px', flexGrow: 1, margin: 0 }}
              />
            </div>
          </div>

          {/* Clear Filters button */}
          {(filterField !== 'All' || filterStatus !== 'All' || filterGpaMin > 0.0 || filterGpaMax < 4.0) && (
            <button 
              className="btn btn-secondary" 
              style={{ padding: '6px 12px', fontSize: '0.8rem', height: 'auto', alignSelf: 'flex-end', border: '1px solid var(--accent-rose)', color: 'var(--accent-rose)' }}
              onClick={() => {
                setFilterField('All');
                setFilterStatus('All');
                setFilterGpaMin(0.0);
                setFilterGpaMax(4.0);
              }}
            >
              Clear
            </button>
          )}
        </div>

        {filteredSubmissions.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No records found. Run a diagnostic and trigger alerts to populate this registry.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="counselor-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Contact Info</th>
                  <th>Field of Study</th>
                  <th>GPA</th>
                  <th>Study / Sleep</th>
                  <th>AI Usage Classifier</th>
                  <th>Burnout Risk</th>
                  <th>Career Threat</th>
                  <th>Recovery Status</th>
                  <th>Advice Notes</th>
                  <th>Timestamp</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubmissions.map(sub => (
                  <tr key={sub.id}>
                    <td style={{ fontWeight: '700' }}>{sub.name}</td>
                    <td>
                      <div style={{ fontSize: '0.85rem' }}>{sub.email}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sub.phone}</div>
                    </td>
                    <td style={{ fontSize: '0.85rem', fontWeight: '500' }}>{sub.Field_of_Study || 'N/A'}</td>
                    <td style={{ fontWeight: '600', fontSize: '0.85rem' }}>
                      {sub.Academic_Performance_GPA !== undefined && sub.Academic_Performance_GPA !== null ? sub.Academic_Performance_GPA.toFixed(2) : 'N/A'}
                    </td>
                    <td style={{ fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                      📚 {sub.Study_Hours_Per_Day !== undefined && sub.Study_Hours_Per_Day !== null ? sub.Study_Hours_Per_Day.toFixed(1) : 'N/A'}h / 
                      🌙 {sub.Sleep_Hours_Per_Night !== undefined && sub.Sleep_Hours_Per_Night !== null ? sub.Sleep_Hours_Per_Night : 'N/A'}h
                    </td>
                    <td>
                      <span className={`badge ${sub.aiType === 'Dependent' ? 'badge-rose' : (sub.aiType === 'Smart User' ? 'badge-green' : 'badge-blue')}`}>
                        {sub.aiType} {sub.AI_Dependency_Score !== undefined && sub.AI_Dependency_Score !== null ? `(${sub.AI_Dependency_Score}%)` : ''}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${sub.burnout === 'High' ? 'badge-rose' : (sub.burnout === 'Medium' ? 'badge-yellow' : 'badge-green')}`}>
                        {sub.burnout}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${sub.career === 'High' ? 'badge-rose' : (sub.career === 'Medium' ? 'badge-yellow' : 'badge-green')}`}>
                        {sub.career}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${sub.status === 'Resolved' ? 'badge-green' : (sub.status === 'Under Recovery' ? 'badge-yellow' : 'badge-blue')}`}>
                        {sub.status || 'No Action'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={sub.intervention_notes}>
                      {sub.intervention_notes || <em style={{ color: 'var(--text-muted)' }}>None</em>}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{sub.timestamp}</td>
                    <td>
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: '4px 8px', fontSize: '0.75rem', height: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}
                        onClick={() => openInterventionModal(sub)}
                      >
                        <HeartHandshake size={12} /> Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {/* Counselor Intervention Modal */}
      {editingSub && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999,
          padding: '20px'
        }}>
          <div className="glass-card fade-in" style={{
            width: '100%', maxWidth: '550px', padding: '30px',
            border: '1px solid var(--border-glass)', borderRadius: '16px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
            maxHeight: '90vh', overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  Intervention Management
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                  Log clinical advice and update statuses for <strong>{editingSub.name}</strong>.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  Diagnostic Profile summary
                </label>
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-glass)', padding: '12px 16px', borderRadius: '8px', fontSize: '0.85rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div><strong>GPA:</strong> {editingSub.Academic_Performance_GPA?.toFixed(2) || 'N/A'}</div>
                    <div><strong>Department:</strong> {editingSub.Field_of_Study || 'N/A'}</div>
                    <div><strong>AI Usage Type:</strong> {editingSub.aiType}</div>
                    <div><strong>Burnout Risk:</strong> {editingSub.burnout}</div>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontSize: '0.8rem' }}>Intervention/Recovery Status</label>
                <select 
                  value={statusInput} 
                  onChange={e => setStatusInput(e.target.value)}
                  style={{
                    background: 'var(--bg-main)', color: 'var(--text-primary)',
                    border: '1px solid var(--border-glass)', borderRadius: '8px',
                    padding: '8px 12px', fontSize: '0.85rem', cursor: 'pointer', width: '100%'
                  }}
                >
                  <option value="No Action">No Action Required</option>
                  <option value="Under Recovery">Under Recovery</option>
                  <option value="Resolved">Resolved / Complete</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontSize: '0.8rem' }}>Counseling Advice & Notes</label>
                <textarea 
                  rows="4" 
                  value={notesInput} 
                  onChange={e => setNotesInput(e.target.value)}
                  placeholder="Enter notes on student guidance, recommended study hour limits, sleep rituals or action plan..."
                  style={{
                    background: 'rgba(255,255,255,0.02)', color: 'var(--text-primary)',
                    border: '1px solid var(--border-glass)', borderRadius: '8px',
                    padding: '10px 14px', fontSize: '0.85rem', resize: 'vertical', width: '100%',
                    fontFamily: 'inherit'
                  }}
                />
              </div>
            </div>

            {interventionStatus && (
              <div style={{
                padding: '10px 14px', borderRadius: '6px', fontSize: '0.8rem', marginBottom: '20px',
                borderLeft: interventionStatus.type === 'error' ? '3px solid var(--accent-rose)' : '3px solid var(--accent-green)',
                background: interventionStatus.type === 'error' ? 'rgba(244,63,94,0.03)' : 'rgba(16,185,129,0.03)',
                color: 'var(--text-primary)'
              }}>
                {interventionStatus.message}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setEditingSub(null)}
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                Cancel
              </button>
              <button 
                type="button" 
                className="btn btn-primary" 
                disabled={savingIntervention}
                onClick={async () => {
                  setSavingIntervention(true);
                  setInterventionStatus(null);
                  try {
                    const res = await fetch(`${backendUrl}/api/submissions/${editingSub.id}/intervention`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        status: statusInput,
                        intervention_notes: notesInput
                      })
                    });
                    if (res.ok) {
                      setInterventionStatus({ type: 'success', message: 'Intervention updated successfully!' });
                      if (onUploadSuccess) {
                        onUploadSuccess(); // Re-fetch submissions
                      }
                      setTimeout(() => setEditingSub(null), 1000);
                    } else {
                      const data = await res.json();
                      setInterventionStatus({ type: 'error', message: data.error || 'Failed to update intervention' });
                    }
                  } catch (err) {
                    console.warn("Backend API offline, saving intervention to local fallback storage...", err);
                    editingSub.status = statusInput;
                    editingSub.intervention_notes = notesInput;
                    setInterventionStatus({ type: 'success', message: 'Intervention updated (Local Fallback Mode)!' });
                    if (onUploadSuccess) {
                      onUploadSuccess();
                    }
                    setTimeout(() => setEditingSub(null), 1000);
                  } finally {
                    setSavingIntervention(false);
                  }
                }}
                style={{
                  background: 'var(--accent-green)', 
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.25)',
                  padding: '8px 16px', fontSize: '0.85rem'
                }}
              >
                {savingIntervention ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
