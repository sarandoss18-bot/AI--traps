import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, Legend, ScatterChart, Scatter, ZAxis
} from 'recharts';
import { 
  Users, Flame, GraduationCap, Clock, Brain, AlertTriangle, TrendingDown, HelpCircle 
} from 'lucide-react';

const COLORS = ['#06B6D4', '#8B5CF6', '#F43F5E', '#10B981', '#F59E0B', '#3B82F6'];

// Beautiful mock statistics in case the backend is loading
const MOCK_STATS = {
  total_students: 500,
  counts_usage: { "Smart User": 224, "Dependent": 201, "Non-User": 75 },
  counts_burnout: { "Low": 165, "Medium": 203, "High": 132 },
  counts_career: { "Low": 235, "Medium": 138, "High": 127 },
  avg_by_class: {
    "Non-User": { "Academic_Performance_GPA": 3.32, "Study_Hours_Per_Day": 5.4, "Sleep_Hours_Per_Night": 7.8, "AI_Dependency_Score": 4.5, "Cognitive_Effort_Score": 8.4, "Self_Reported_Learning_Rate": 7.9 },
    "Smart User": { "Academic_Performance_GPA": 3.65, "Study_Hours_Per_Day": 4.2, "Sleep_Hours_Per_Night": 7.2, "AI_Dependency_Score": 34.6, "Cognitive_Effort_Score": 7.2, "Self_Reported_Learning_Rate": 8.5 },
    "Dependent": { "Academic_Performance_GPA": 2.76, "Study_Hours_Per_Day": 2.3, "Sleep_Hours_Per_Night": 5.4, "AI_Dependency_Score": 84.1, "Cognitive_Effort_Score": 2.4, "Self_Reported_Learning_Rate": 3.2 }
  },
  field_burnout: {
    "Computer Science": { "Low": 32, "Medium": 65, "High": 53 },
    "Engineering": { "Low": 28, "Medium": 58, "High": 39 },
    "Business": { "Low": 35, "Medium": 30, "High": 10 },
    "Sciences": { "Low": 25, "Medium": 22, "High": 13 },
    "Arts": { "Low": 25, "Medium": 18, "High": 7 },
    "Medical": { "Low": 20, "Medium": 10, "High": 10 }
  },
  purpose_dep: {
    "Code Generation": 62.4,
    "Essay Writing": 78.5,
    "Research": 42.1,
    "Solving Homework": 84.9,
    "Exam Prep": 38.6,
    "None": 4.2
  },
  scatter_data: Array.from({ length: 40 }, (_, i) => ({
    AI_Dependency_Score: Math.floor(Math.random() * 95) + 5,
    Cognitive_Effort_Score: Math.max(1, Math.min(10, Math.floor(11 - (Math.random() * 3 + (i % 2 === 0 ? 0.08 : 0.02) * (i * 2.2))))),
    Academic_Performance_GPA: (Math.random() * 1.5 + 2.4).toFixed(2),
    AI_Usage_Type: i % 3 === 0 ? 'Dependent' : (i % 3 === 1 ? 'Smart User' : 'Non-User')
  }))
};

// Helper to filter mock statistics when backend is offline
const filterMockData = (mock, field, minGpa, maxGpa) => {
  if (field === 'All' && minGpa === 0.0 && maxGpa === 4.0) {
    return mock;
  }

  // Filter raw-ish scatter data
  const filteredScatter = mock.scatter_data.filter(item => {
    const gpaVal = parseFloat(item.Academic_Performance_GPA);
    const gpaMatch = gpaVal >= minGpa && gpaVal <= maxGpa;
    
    // Assign fields deterministically for mock data filtering
    const mockFields = ["Computer Science", "Engineering", "Business", "Sciences", "Arts", "Medical"];
    const idx = Math.floor((item.AI_Dependency_Score + item.Cognitive_Effort_Score * 10) % mockFields.length);
    const itemField = mockFields[idx];
    const fieldMatch = field === 'All' || itemField.toLowerCase() === field.toLowerCase();
    
    return gpaMatch && fieldMatch;
  });

  const total = filteredScatter.length;
  if (total === 0) {
    return {
      total_students: 0,
      counts_usage: { "Smart User": 0, "Dependent": 0, "Non-User": 0 },
      counts_burnout: { "Low": 0, "Medium": 0, "High": 0 },
      counts_career: { "Low": 0, "Medium": 0, "High": 0 },
      avg_by_class: {
        "Non-User": { "Academic_Performance_GPA": 0, "Study_Hours_Per_Day": 0, "Sleep_Hours_Per_Night": 0, "AI_Dependency_Score": 0, "Cognitive_Effort_Score": 0, "Self_Reported_Learning_Rate": 0 },
        "Smart User": { "Academic_Performance_GPA": 0, "Study_Hours_Per_Day": 0, "Sleep_Hours_Per_Night": 0, "AI_Dependency_Score": 0, "Cognitive_Effort_Score": 0, "Self_Reported_Learning_Rate": 0 },
        "Dependent": { "Academic_Performance_GPA": 0, "Study_Hours_Per_Day": 0, "Sleep_Hours_Per_Night": 0, "AI_Dependency_Score": 0, "Cognitive_Effort_Score": 0, "Self_Reported_Learning_Rate": 0 }
      },
      field_burnout: {},
      purpose_dep: {},
      scatter_data: []
    };
  }

  const counts_usage = { "Smart User": 0, "Dependent": 0, "Non-User": 0 };
  const counts_burnout = { "Low": 0, "Medium": 0, "High": 0 };
  const counts_career = { "Low": 0, "Medium": 0, "High": 0 };

  filteredScatter.forEach(item => {
    if (counts_usage[item.AI_Usage_Type] !== undefined) counts_usage[item.AI_Usage_Type]++;
    
    let burnout = 'Low';
    if (item.AI_Dependency_Score > 60) burnout = 'High';
    else if (item.AI_Dependency_Score > 30) burnout = 'Medium';
    counts_burnout[burnout]++;

    let career = 'Low';
    if (item.AI_Dependency_Score > 75) career = 'High';
    else if (item.AI_Dependency_Score > 40) career = 'Medium';
    counts_career[career]++;
  });

  return {
    total_students: total,
    counts_usage,
    counts_burnout,
    counts_career,
    avg_by_class: mock.avg_by_class,
    field_burnout: mock.field_burnout,
    purpose_dep: mock.purpose_dep,
    scatter_data: filteredScatter
  };
};

export default function Dashboard({ backendUrl }) {
  const [stats, setStats] = useState(MOCK_STATS);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);

  // Filters State
  const [fieldOfStudy, setFieldOfStudy] = useState('All');
  const [gpaMin, setGpaMin] = useState(0.0);
  const [gpaMax, setGpaMax] = useState(4.0);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (fieldOfStudy && fieldOfStudy !== 'All') {
      params.append('field_of_study', fieldOfStudy);
    }
    params.append('gpa_min', gpaMin);
    params.append('gpa_max', gpaMax);

    fetch(`${backendUrl}/api/statistics?${params.toString()}`)
      .then(res => {
        if (!res.ok) throw new Error('API failure');
        return res.json();
      })
      .then(data => {
        setStats(data);
        setLoading(false);
        setUsingMock(false);
      })
      .catch(err => {
        console.warn("Could not load stats from backend API. Using mock data fallback.", err);
        const filteredMock = filterMockData(MOCK_STATS, fieldOfStudy, gpaMin, gpaMax);
        setStats(filteredMock);
        setLoading(false);
        setUsingMock(true);
      });
  }, [backendUrl, fieldOfStudy, gpaMin, gpaMax]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="btn-accent-cyan" style={{ padding: '20px 40px', borderRadius: '12px' }}>
          Initializing Neural Dashboard...
        </div>
      </div>
    );
  }

  // Pre-process chart formats
  const usageChartData = Object.entries(stats.counts_usage).map(([name, value]) => ({ name, value }));
  const burnoutChartData = Object.entries(stats.counts_burnout).map(([name, value]) => ({ name, value }));
  const careerChartData = Object.entries(stats.counts_career).map(([name, value]) => ({ name, value }));
  
  const comparisonsData = Object.entries(stats.avg_by_class).map(([key, val]) => ({
    name: key,
    GPA: parseFloat(((val.Academic_Performance_GPA || 0) * 2.5).toFixed(2)), // Scaled for comparison
    StudyHours: val.Study_Hours_Per_Day || 0,
    SleepHours: val.Sleep_Hours_Per_Night || val.sleep_hours_per_night || 0,
    CognitiveEffort: val.Cognitive_Effort_Score || 0,
    LearningRate: val.Self_Reported_Learning_Rate || 0
  }));

  const majorBurnoutData = Object.entries(stats.field_burnout).map(([field, risks]) => ({
    field,
    Low: risks.Low || 0,
    Medium: risks.Medium || 0,
    High: risks.High || 0
  }));

  const purposeDepData = Object.entries(stats.purpose_dep).map(([purpose, score]) => ({
    purpose,
    Dependency: parseFloat((score || 0).toFixed(1))
  }));

  return (
    <div className="fade-in">
      <div className="content-header">
        <h1 className="content-title">Cognitive Diagnostic Dashboard</h1>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <p className="content-subtitle">Analytical insights from {stats.total_students} student profiles</p>
          {usingMock && (
            <span className="badge badge-yellow" style={{ fontSize: '0.8rem' }}>
              💡 Sandboxed Demo Data (Backend Offline)
            </span>
          )}
        </div>
      </div>

      {/* Dynamic Filters Bar */}
      <div className="glass-card" style={{ padding: '16px 20px', marginBottom: '24px', display: 'flex', gap: '24px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Filters:</span>
        </div>

        {/* Field of Study Dropdown */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '180px' }}>
          <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Field of Study</label>
          <select 
            value={fieldOfStudy} 
            onChange={e => setFieldOfStudy(e.target.value)}
            style={{ 
              background: 'rgba(255,255,255,0.02)', 
              color: 'var(--text-primary)', 
              border: '1px solid var(--border-glass)', 
              borderRadius: '8px', 
              padding: '8px 12px', 
              fontSize: '0.85rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="All" style={{ background: 'var(--bg-sidebar)' }}>All Departments</option>
            <option value="Computer Science" style={{ background: 'var(--bg-sidebar)' }}>Computer Science</option>
            <option value="Engineering" style={{ background: 'var(--bg-sidebar)' }}>Engineering</option>
            <option value="Business" style={{ background: 'var(--bg-sidebar)' }}>Business</option>
            <option value="Sciences" style={{ background: 'var(--bg-sidebar)' }}>Sciences</option>
            <option value="Arts" style={{ background: 'var(--bg-sidebar)' }}>Arts</option>
            <option value="Medical" style={{ background: 'var(--bg-sidebar)' }}>Medical</option>
          </select>
        </div>

        {/* GPA Range Slider */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flexGrow: 1, minWidth: '280px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>GPA Range Filter</label>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>{gpaMin.toFixed(1)} - {gpaMax.toFixed(1)}</span>
          </div>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexGrow: 1 }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Min</span>
              <input 
                type="range" 
                min="0.0" 
                max="4.0" 
                step="0.1" 
                value={gpaMin} 
                onChange={e => setGpaMin(Math.min(parseFloat(e.target.value), gpaMax))}
                className="range-slider"
                style={{ margin: 0, height: '4px', flexGrow: 1 }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexGrow: 1 }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Max</span>
              <input 
                type="range" 
                min="0.0" 
                max="4.0" 
                step="0.1" 
                value={gpaMax} 
                onChange={e => setGpaMax(Math.max(parseFloat(e.target.value), gpaMin))}
                className="range-slider"
                style={{ margin: 0, height: '4px', flexGrow: 1 }}
              />
            </div>
          </div>
        </div>

        {/* Reset Filters */}
        {(fieldOfStudy !== 'All' || gpaMin > 0.0 || gpaMax < 4.0) && (
          <button 
            className="btn btn-secondary" 
            style={{ padding: '8px 16px', fontSize: '0.8rem', height: 'auto', alignSelf: 'flex-end', border: '1px solid var(--accent-rose)', color: 'var(--accent-rose)' }}
            onClick={() => {
              setFieldOfStudy('All');
              setGpaMin(0.0);
              setGpaMax(4.0);
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {stats.total_students === 0 ? (
        <div className="glass-card text-center fade-in" style={{ padding: '60px', marginTop: '20px', textAlign: 'center' }}>
          <TrendingDown size={48} style={{ color: 'var(--accent-rose)', margin: '0 auto 16px' }} className="float" />
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>No Profiles Match Filters</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto 20px', lineHeight: '1.5' }}>
            There are no student diagnostic reports matching the selected Department and GPA parameters.
          </p>
          <button 
            className="btn btn-primary" 
            onClick={() => {
              setFieldOfStudy('All');
              setGpaMin(0.0);
              setGpaMax(4.0);
            }}
          >
            Reset Filter Options
          </button>
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="stats-grid">
            <div className="glass-card stat-card">
              <div className="stat-info">
                <span className="stat-label">Critical Dependency</span>
                <span className="stat-value">
                  {stats.total_students > 0 && stats.counts_usage["Dependent"] !== undefined ? Math.round(((stats.counts_usage["Dependent"] || 0) / stats.total_students) * 100) : 0}%
                </span>
              </div>
              <div className="stat-icon rose">
                <AlertTriangle size={24} />
              </div>
            </div>

            <div className="glass-card stat-card">
              <div className="stat-info">
                <span className="stat-label">Smart AI Adapters</span>
                <span className="stat-value">
                  {stats.total_students > 0 && stats.counts_usage["Smart User"] !== undefined ? Math.round(((stats.counts_usage["Smart User"] || 0) / stats.total_students) * 100) : 0}%
                </span>
              </div>
              <div className="stat-icon cyan">
                <Users size={24} />
              </div>
            </div>

            <div className="glass-card stat-card">
              <div className="stat-info">
                <span className="stat-label">High Burnout Risk</span>
                <span className="stat-value">
                  {stats.total_students > 0 && stats.counts_burnout["High"] !== undefined ? Math.round(((stats.counts_burnout["High"] || 0) / stats.total_students) * 100) : 0}%
                </span>
              </div>
              <div className="stat-icon purple">
                <Flame size={24} />
              </div>
            </div>

            <div className="glass-card stat-card">
              <div className="stat-info">
                <span className="stat-label">Active Learning GPA</span>
                <span className="stat-value">
                  {(stats.avg_by_class["Smart User"]?.Academic_Performance_GPA || 0).toFixed(2)}
                </span>
              </div>
              <div className="stat-icon green">
                <GraduationCap size={24} />
              </div>
            </div>
          </div>

          {/* Charts Panel */}
          <div className="charts-grid">
            {/* Comparison Radar/Bar */}
            <div className="glass-card chart-card">
              <div className="chart-header">
                <h3 className="chart-title">Learning Archetype Breakdown</h3>
                <span className="chart-desc">Average metrics by student AI usage profile</span>
              </div>
              <div className="chart-wrapper">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-glass)" />
                    <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} />
                    <YAxis stroke="#9CA3AF" fontSize={12} />
                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '8px', color: 'var(--text-primary)' }} />
                    <Legend />
                    <Bar dataKey="CognitiveEffort" name="Cognitive Effort (1-10)" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="LearningRate" name="Learning Rate (1-10)" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="StudyHours" name="Study Hours/Day" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="SleepHours" name="Sleep Hours/Night" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Major vs Burnout */}
            <div className="glass-card chart-card">
              <div className="chart-header">
                <h3 className="chart-title">Burnout Levels by Department</h3>
                <span className="chart-desc">High, Medium, and Low risk distributions</span>
              </div>
              <div className="chart-wrapper">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={majorBurnoutData} stackOffset="expand" margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-glass)" />
                    <XAxis dataKey="field" stroke="#9CA3AF" fontSize={10} angle={-15} textAnchor="end" height={50} />
                    <YAxis stroke="#9CA3AF" fontSize={12} tickFormatter={(tick) => `${Math.round(tick * 100)}%`} />
                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '8px', color: 'var(--text-primary)' }} />
                    <Legend />
                    <Bar dataKey="Low" name="Low Risk" stackId="a" fill="#10B981" />
                    <Bar dataKey="Medium" name="Medium Risk" stackId="a" fill="#F59E0B" />
                    <Bar dataKey="High" name="High Risk" stackId="a" fill="#F43F5E" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Scatter: AI Dependency vs Cognitive Effort */}
            <div className="glass-card chart-card">
              <div className="chart-header">
                <h3 className="chart-title">Under-Thinking Correlation Analysis</h3>
                <span className="chart-desc">Cognitive effort vs. AI dependency scores</span>
              </div>
              <div className="chart-wrapper">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-glass)" />
                    <XAxis type="number" dataKey="AI_Dependency_Score" name="AI Dependency" unit="%" stroke="#9CA3AF" fontSize={11} />
                    <YAxis type="number" dataKey="Cognitive_Effort_Score" name="Cognitive Effort" unit="/10" stroke="#9CA3AF" fontSize={11} />
                    <ZAxis type="number" dataKey="Academic_Performance_GPA" range={[60, 200]} name="GPA" />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '8px', color: 'var(--text-primary)' }} />
                    <Legend />
                    <Scatter name="Student Profiles" data={stats.scatter_data} fill="#6366F1">
                      {stats.scatter_data.map((entry, index) => {
                        const color = entry.AI_Dependency_Score > 65 ? '#F43F5E' : (entry.AI_Dependency_Score > 25 ? '#06B6D4' : '#3B82F6');
                        return <Cell key={`cell-${index}`} fill={color} />;
                      })}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Donut of AI Purposes */}
            <div className="glass-card chart-card">
              <div className="chart-header">
                <h3 className="chart-title">Average AI Dependency by Task Purpose</h3>
                <span className="chart-desc">Delegated tasks and their associated dependency rates</span>
              </div>
              <div className="chart-wrapper">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={purposeDepData} layout="vertical" margin={{ top: 10, right: 10, left: 30, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-glass)" />
                    <XAxis type="number" stroke="#9CA3AF" fontSize={11} />
                    <YAxis type="category" dataKey="purpose" stroke="#9CA3AF" fontSize={11} />
                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '8px', color: 'var(--text-primary)' }} />
                    <Bar dataKey="Dependency" name="Dependency Score" fill="#06B6D4" radius={[0, 4, 4, 0]}>
                      {purposeDepData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.Dependency > 70 ? '#F43F5E' : (entry.Dependency > 40 ? '#8B5CF6' : '#10B981')} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
