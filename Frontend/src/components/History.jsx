import React, { useState, useEffect } from 'react';
import { Calendar, Brain, ShieldAlert, Award, FileText, ArrowRight, Loader2, BookOpen } from 'lucide-react';

export default function History({ backendUrl, studentId, onSelectResult }) {
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${backendUrl}/history/${studentId}`);
      if (!res.ok) throw new Error('Failed to load assessment history');
      const data = await res.json();
      if (data.success) {
        setHistoryList(data.history || []);
      } else {
        throw new Error(data.message || 'Failed to fetch history');
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (studentId) {
      fetchHistory();
    }
  }, [studentId]);

  const getUsageBadgeClass = (type) => {
    if (type === 'Dependent') return 'badge-rose';
    if (type === 'Smart User') return 'badge-green';
    return 'badge-blue';
  };

  const getRiskBadgeClass = (level) => {
    if (level === 'High' || (typeof level === 'number' && level >= 70)) return 'badge-rose';
    if (level === 'Medium' || (typeof level === 'number' && level >= 35)) return 'badge-yellow';
    return 'badge-green';
  };

  const formatCareerRisk = (risk) => {
    if (typeof risk === 'number') {
      if (risk >= 70) return 'High';
      if (risk >= 35) return 'Medium';
      return 'Low';
    }
    return risk || 'Low';
  };

  if (loading) {
    return (
      <div className="glass-card text-center" style={{ padding: '60px', maxWidth: '600px', margin: '10vh auto', textAlign: 'center' }}>
        <Loader2 className="float" style={{ color: 'var(--accent-cyan)', margin: '0 auto 20px', width: '48px', height: '48px', animation: 'spin 2s linear infinite' }} />
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>Retrieving Diagnostic History...</h3>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Accessing secure database servers...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card text-center" style={{ padding: '40px', maxWidth: '600px', margin: '10vh auto', textAlign: 'center', borderColor: 'var(--accent-rose)' }}>
        <ShieldAlert size={48} style={{ color: 'var(--accent-rose)', margin: '0 auto 20px' }} />
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>Failed to Load History</h3>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>{error}</p>
        <button className="btn btn-secondary" onClick={fetchHistory}>Retry Connection</button>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div className="content-header" style={{ marginBottom: '30px' }}>
        <h1 className="content-title">Assessment History Logs</h1>
        <p className="content-subtitle">Review your past cognitive evaluations, AI dependencies, and physiological diagnostic reports</p>
      </div>

      {historyList.length === 0 ? (
        <div className="glass-card text-center" style={{ padding: '60px', textAlign: 'center' }}>
          <BookOpen size={48} className="float" style={{ color: 'var(--accent-purple)', margin: '0 auto 20px' }} />
          <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>No Diagnostic Logs Yet</h3>
          <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: '24px', maxWidth: '500px', margin: '0 auto 24px' }}>
            It looks like you haven't completed any diagnostic assessments. Complete the AI Dependency form to catalog your first entry.
          </p>
          <button className="btn btn-primary" onClick={() => onSelectResult(null, 'predictor')}>
            Take Diagnostic Assessment
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {historyList.map((item) => (
            <div 
              key={item.id} 
              className="glass-card" 
              style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                padding: '20px 24px', 
                flexWrap: 'wrap', 
                gap: '16px',
                borderLeft: '4px solid ' + (item.dependency_type === 'Dependent' ? 'var(--accent-rose)' : 'var(--accent-cyan)')
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    <Calendar size={14} />
                    <span>{item.date}</span>
                  </div>
                  <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Diagnostic Scan #{item.id}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.7rem', display: 'block', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 600 }}>AI USAGE</span>
                    <span className={`badge ${getUsageBadgeClass(item.dependency_type)}`}>
                      {item.dependency_type} {item.inputs && item.inputs.AI_Dependency_Score !== undefined ? `(${item.inputs.AI_Dependency_Score}%)` : ''}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.7rem', display: 'block', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 600 }}>BURNOUT</span>
                    <span className={`badge ${getRiskBadgeClass(item.burnout_risk)}`}>
                      {item.burnout_risk}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.7rem', display: 'block', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 600 }}>CAREER RISK</span>
                    <span className={`badge ${getRiskBadgeClass(item.career_risk)}`}>
                      {formatCareerRisk(item.career_risk)}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => onSelectResult(item)}
                  style={{ padding: '10px 18px', fontSize: '0.85rem', gap: '6px' }}
                >
                  Load Details <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
