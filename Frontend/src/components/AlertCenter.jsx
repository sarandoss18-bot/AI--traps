import React, { useState, useEffect } from 'react';
import { 
  FileText, Mail, CheckCircle2, 
  ExternalLink, Laptop, ShieldCheck, MailOpen, Eye, Trash2 
} from 'lucide-react';

export default function AlertCenter({ backendUrl, inputs, predictions, onRegisterSubmission, user }) {
  const [name, setName] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (user) {
      if (user.username) setName(user.username);
      if (user.email) setEmail(user.email);
    }
  }, [user]);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  
  // Local sandboxed lists
  const [sentEmails, setSentEmails] = useState([]);
  const [selectedSandboxEmail, setSelectedSandboxEmail] = useState(null);
  


  const fetchEmails = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/alert/emails`);
      if (!res.ok) throw new Error('Failed to fetch sandbox emails');
      const data = await res.json();
      setSentEmails(data);
      if (data.length > 0) {
        setSelectedSandboxEmail(prev => {
          if (!prev) return data[0];
          const exists = data.find(m => m.id === prev.id);
          return exists || data[0];
        });
      } else {
        setSelectedSandboxEmail(null);
      }
    } catch (err) {
      console.error('Failed to fetch sandbox emails:', err);
    }
  };

  useEffect(() => {
    fetchEmails();
  }, [backendUrl]);

  const payload = {
    name: name || 'Student Assessment',
    email: email || 'student@example.com',
    phone: phone || '+919999999999',
    inputs,
    predictions
  };

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      const res = await fetch(`${backendUrl}/api/alert/pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('PDF generation failed');
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AI_Trap_Report_${payload.name.replace(/\s+/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      // Save submission log
      onRegisterSubmission(payload.name, payload.email, payload.phone, 'PDF Download');
    } catch (err) {
      console.error(err);
      alert('Failed to generate PDF. Is the backend running?');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleSendEmail = async () => {
    if (!email) {
      alert('Please enter an email address first.');
      return;
    }
    setSendingEmail(true);
    try {
      const res = await fetch(`${backendUrl}/api/alert/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Email dispatch failed');
      const data = await res.json();
      
      if (data.status === 'success') {
        await fetchEmails();
        onRegisterSubmission(payload.name, email, phone || 'N/A', 'Email Sent');
        alert(`Email Sent Successfully! (Mode: ${data.mode === 'sandbox' ? 'Simulated/Sandboxed' : 'Live'})`);
      } else if (data.status === 'error') {
        alert(`Email sending failed: ${data.message}`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to trigger email alert. Is the backend running?');
    } finally {
      setSendingEmail(false);
    }
  };



  const handleDeleteEmail = async (filename) => {
    try {
      const res = await fetch(`${backendUrl}/api/alert/emails/${filename}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete email');
      await fetchEmails();
    } catch (err) {
      console.error(err);
      alert('Failed to delete email from sandbox.');
    }
  };

  const handleClearEmails = async () => {
    if (!window.confirm('Are you sure you want to clear all sandboxed emails?')) return;
    try {
      const res = await fetch(`${backendUrl}/api/alert/emails/clear`, {
        method: 'POST'
      });
      if (!res.ok) throw new Error('Failed to clear emails');
      await fetchEmails();
    } catch (err) {
      console.error(err);
      alert('Failed to clear sandbox emails.');
    }
  };

  return (
    <div className="fade-in" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div className="content-header">
        <h1 className="content-title">Neural Alert & Dispatch Center</h1>
        <p className="content-subtitle">Distribute reports and trigger recovery workflows across communications channels</p>
      </div>

      {/* Target Details Form */}
      <div className="glass-card" style={{ marginBottom: '30px' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '20px', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-glass)', paddingBottom: '10px' }}>
          Diagnostic Target Details
        </h3>
        <div className="form-group-grid">
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input 
              type="text" placeholder="e.g. John Doe" 
              value={name} onChange={e => setName(e.target.value)} 
            />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input 
              type="email" placeholder="e.g. john@example.com" 
              value={email} onChange={e => setEmail(e.target.value)} 
            />
          </div>
        </div>
        <div className="form-group" style={{ maxWidth: '50%' }}>
          <label className="form-label">Phone Number (Optional)</label>
          <input 
            type="text" placeholder="e.g. +919080706050" 
            value={phone} onChange={e => setPhone(e.target.value)} 
          />
        </div>
      </div>

      {/* Actions Grid */}
      <div className="alert-channels">
        <div className="glass-card channel-card">
          <div className="channel-icon pdf">
            <FileText size={28} />
          </div>
          <div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text-primary)' }}>PDF Report</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>Compile diagnostic scores into a formal PDF download</p>
          </div>
          <button 
            className="btn btn-secondary" style={{ width: '100%' }}
            onClick={handleDownloadPdf} disabled={generatingPdf}
          >
            {generatingPdf ? 'Generating PDF...' : 'Download PDF'}
          </button>
        </div>

        <div className="glass-card channel-card">
          <div className="channel-icon email">
            <Mail size={28} />
          </div>
          <div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text-primary)' }}>Email Alert</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>Send results with PDF attachment via SMTP service</p>
          </div>
          <button 
            className="btn btn-secondary" style={{ width: '100%' }}
            onClick={handleSendEmail} disabled={sendingEmail}
          >
            {sendingEmail ? 'Sending Email...' : 'Send Email'}
          </button>
        </div>


      </div>

      {/* Local SMTP Sandbox Monitor */}
      <div className="glass-card email-sandbox-container">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <Laptop size={18} className="badge-purple" style={{ border: 'none', background: 'none' }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            Local SMTP Sandbox Server Client (Simulated Mailbox)
          </h3>
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
          When SMTP keys are missing, the Python server falls back to sandboxing emails. Inspect them live below:
        </p>
        
        {sentEmails.length === 0 ? (
          <div className="sandbox-inbox-grid" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed' }}>
            <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
              <MailOpen size={48} style={{ margin: '0 auto 10px', strokeWidth: '1.5' }} />
              <p style={{ margin: 0, fontSize: '0.9rem' }}>Mailbox Empty. Trigger an 'Email Alert' above to catch outgoing mails.</p>
            </div>
          </div>
        ) : (
          <div className="sandbox-inbox-grid">
            {/* List */}
            <div className="sandbox-inbox-list">
              <div className="inbox-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Outgoing Mails ({sentEmails.length})</span>
                <button 
                  onClick={handleClearEmails} 
                  className="btn" 
                  style={{ fontSize: '0.7rem', padding: '3px 8px', height: 'auto', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)' }}
                >
                  Clear All
                </button>
              </div>
              {sentEmails.map(mail => (
                <div 
                  key={mail.id} 
                  className={`email-list-item ${selectedSandboxEmail?.id === mail.id ? 'active' : ''}`}
                  onClick={() => setSelectedSandboxEmail(mail)}
                >
                  <div className="email-item-meta">
                    <span>{mail.date}</span>
                    <span className="badge badge-purple" style={{ fontSize: '0.6rem', padding: '1px 5px' }}>{mail.mode}</span>
                  </div>
                  <div className="email-item-subject">{mail.subject}</div>
                  <div className="email-item-to">To: {mail.to}</div>
                </div>
              ))}
            </div>
            {/* Body */}
            <div className="sandbox-email-detail" style={{ display: 'flex', flexDirection: 'column', padding: 0 }}>
              {selectedSandboxEmail ? (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    padding: '12px 20px', 
                    borderBottom: '1px solid #e2e8f0', 
                    background: '#f8fafc',
                    color: '#475569'
                  }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>File: {selectedSandboxEmail.filename}</span>
                    <button 
                      onClick={() => handleDeleteEmail(selectedSandboxEmail.filename)}
                      className="btn"
                      style={{ 
                        fontSize: '0.75rem', 
                        padding: '6px 12px', 
                        background: '#ef4444', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '6px', 
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        height: 'auto'
                      }}
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                  <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1, background: 'white' }}>
                    <div dangerouslySetInnerHTML={{ __html: selectedSandboxEmail.content }} />
                  </div>
                </div>
              ) : (
                <div className="sandbox-no-email" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                  <Eye size={36} style={{ marginBottom: '8px' }} />
                  <p>Select an email to view its output</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>


    </div>
  );
}
