import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  CheckCircle, 
  ArrowRight, 
  RefreshCw, 
  AlertCircle, 
  FileText, 
  Brain,
  Cpu,
  Moon,
  Workflow,
  BrainCircuit,
  AlertTriangle 
} from 'lucide-react';

const iconMap = {
  Cpu,
  Moon,
  Workflow,
  BrainCircuit,
  AlertTriangle
};

const getFactorCardData = (factor) => {
  const text = factor.toLowerCase();
  
  if (text.includes('sleep') || text.includes('inadequate sleep')) {
    return {
      icon: 'Moon',
      title: 'Sleep Deprivation',
      colorClass: 'yellow',
      desc: factor
    };
  }
  
  if (text.includes('dependency') || text.includes('ai usage') || text.includes('reliance')) {
    return {
      icon: 'Cpu',
      title: 'AI Over-Dependency',
      colorClass: 'purple',
      desc: factor
    };
  }
  
  if (text.includes('cognitive') || text.includes('under-thinking') || text.includes('effort')) {
    return {
      icon: 'BrainCircuit',
      title: 'Cognitive Disengagement',
      colorClass: 'rose',
      desc: factor
    };
  }
  
  if (text.includes('outsourcing') || text.includes('complexity') || text.includes('delegat')) {
    return {
      icon: 'Workflow',
      title: 'Complexity Outsourcing',
      colorClass: 'cyan',
      desc: factor
    };
  }
  
  return {
    icon: 'AlertTriangle',
    title: 'Diagnostic Alert',
    colorClass: 'rose',
    desc: factor
  };
};

export default function ResultsDisplay({ predictions, onReset, onViewRecovery, onViewAlerts, inputs, backendUrl, user }) {
  const { AI_Usage_Type, Burnout_Risk_Level, Career_Risk_Level, Risk_Factors } = predictions;
  const {
    Age = 20,
    Gender = 'Male',
    Field_of_Study = 'Computer Science',
    Study_Hours_Per_Day = 4.0,
    AI_Usage_Hours_Per_Day = 2.0,
    AI_Purpose = 'Research',
    AI_Dependency_Score = 40,
    Task_Complexity_Delegated = 30,
    Self_Reported_Learning_Rate = 7,
    Cognitive_Effort_Score = 7,
    Burnout_Symptom_Frequency = 'Sometimes',
    Sleep_Hours_Per_Night = 7,
    Academic_Performance_GPA = 3.2,
    GPA_Scale = 4
  } = inputs || {};
  
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [animate, setAnimate] = useState(false);
  const [showCriticalAlert, setShowCriticalAlert] = useState(false);

  useEffect(() => {
    // Small delay to ensure the browser registers the initial 0 value before animating
    const timer = setTimeout(() => {
      setAnimate(true);
    }, 100);
    
    // Show critical alert popup after animations play, only if score is > 80
    if (AI_Dependency_Score > 80) {
      const alertTimer = setTimeout(() => {
        setShowCriticalAlert(true);
      }, 1500);
      return () => {
        clearTimeout(timer);
        clearTimeout(alertTimer);
      };
    }

    return () => clearTimeout(timer);
  }, [AI_Dependency_Score]);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    const payloadName = user?.username || 'Student Assessment';
    const payload = {
      name: payloadName,
      email: user?.email || 'student@example.com',
      phone: '',
      inputs,
      predictions
    };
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
      a.download = `AI_Trap_Report_${payloadName.replace(/\s+/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      alert('PDF Report generated and downloaded successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to generate PDF report. Is the backend running?');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleShareWhatsApp = () => {
    // Re-resolve career risk representation for sharing message
    let careerText = Career_Risk_Level;
    const careerNum = Number(Career_Risk_Level);
    if (!isNaN(careerNum) && careerNum > 0) {
      if (careerNum >= 70) careerText = 'High';
      else if (careerNum >= 35) careerText = 'Medium';
      else careerText = 'Low';
    }

    const message = `Hey! I just completed my AI dependency diagnostics on the AI-Trap Monitor app. Here are my results:\n\n📊 AI Dependency Score: ${AI_Dependency_Score}%\n🤖 AI Classifier: ${AI_Usage_Type}\n🔥 Burnout Risk: ${Burnout_Risk_Level}\n💼 Career Danger Threat: ${careerText}\n\nDiagnose your AI dependency, cognitive retention, and burnout risks here: ${window.location.origin}/`;
    
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  // Configuration for gauges based on risk level (handles both category strings and numeric values)
  const getRiskScore = (level) => {
    const num = Number(level);
    if (!isNaN(num) && num > 0) return num;
    
    if (level === 'High') return 90;
    if (level === 'Medium') return 55;
    return 15;
  };

  const getRiskColor = (level) => {
    const num = Number(level);
    if (!isNaN(num) && num > 0) {
      if (num >= 70) return 'var(--accent-rose)';
      if (num >= 35) return 'var(--accent-yellow)';
      return 'var(--accent-green)';
    }
    
    if (level === 'High') return 'var(--accent-rose)';
    if (level === 'Medium') return 'var(--accent-yellow)';
    if (level === 'Low') return 'var(--accent-green)';
    return 'var(--accent-blue)';
  };

  const getUsageColor = (type) => {
    if (type === 'Dependent') return 'var(--accent-rose)';
    if (type === 'Smart User') return 'var(--accent-green)';
    return 'var(--accent-blue)';
  };

  const getOutcomeType = (title, level) => {
    const num = Number(level);
    
    if (title === "AI Usage Classifier") {
      if (level === "Dependent") return "bad";
      if (level === "Smart User") return "good";
      return "neutral";
    }
    
    if (!isNaN(num) && num > 0) {
      if (num >= 70) return "bad";
      if (num <= 30) return "good";
      return "neutral";
    }
    
    if (level === "High") return "bad";
    if (level === "Low") return "good";
    return "neutral";
  };

  const renderGauge = (title, level, isUsageType = false, subText = "") => {
    // Resolve human-readable text label if level is a numeric score
    let displayLevel = level;
    let score = 0;
    let color = 'var(--accent-blue)';
    let outcomeType = 'neutral';

    if (title === "AI Dependency Score") {
      score = Number(level) || 0;
      if (score >= 70) {
        color = 'var(--accent-rose)';
        outcomeType = 'bad';
      } else if (score >= 40) {
        color = 'var(--accent-yellow)';
        outcomeType = 'neutral';
      } else {
        color = 'var(--accent-green)';
        outcomeType = 'good';
      }
      displayLevel = subText || (score >= 70 ? 'Dependent' : (score >= 40 ? 'Smart User' : 'Non-User'));
    } else if (isUsageType) {
      score = level === 'Dependent' ? 95 : (level === 'Smart User' ? 30 : 5);
      color = getUsageColor(level);
      outcomeType = level === 'Dependent' ? 'bad' : (level === 'Smart User' ? 'good' : 'neutral');
      displayLevel = level;
    } else {
      score = getRiskScore(level);
      color = getRiskColor(level);
      outcomeType = getOutcomeType(title, level);
      
      const num = Number(level);
      if (!isNaN(num) && num > 0) {
        if (num >= 70) displayLevel = 'High';
        else if (num >= 35) displayLevel = 'Medium';
        else displayLevel = 'Low';
      }
    }
    
    // SVG Dasharray settings
    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    
    // Animate transition from 0 to target score
    const targetScore = animate ? score : 0;
    const strokeDashoffset = circumference - (targetScore / 100) * circumference;

    return (
      <div className="glass-card result-metric-card fade-in" style={{ position: 'relative', overflow: 'hidden' }}>
        {/* Glowing backdrop reflection behind the whole card if AI Dependency is Critical */}
        {((title === "AI Dependency Score" && score >= 70) || (isUsageType && level === 'Dependent')) && (
          <div style={{
            position: 'absolute',
            top: '-20%',
            left: '-20%',
            width: '140%',
            height: '140%',
            background: 'radial-gradient(circle, rgba(244, 63, 94, 0.08) 0%, transparent 60%)',
            zIndex: 0,
            pointerEvents: 'none'
          }} />
        )}

        <div className="metric-gauge" style={{ position: 'relative', zIndex: 1 }}>
          {/* Animated Storm (Rain & Lightning) for Bad/High Risk Outcomes */}
          {outcomeType === "bad" && (
            <svg style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '136px',
              height: '136px',
              zIndex: 0,
              pointerEvents: 'none',
            }} viewBox="0 0 100 100">
              {/* Rain drops falling */}
              <g stroke={color} strokeWidth="1.2" strokeLinecap="round" opacity="0.5">
                {/* Drop 1 */}
                <line x1="30" y1="-10" x2="27" y2="0">
                  <animate attributeName="y1" values="-10;110" dur="1.2s" repeatCount="indefinite" begin="0s" />
                  <animate attributeName="y2" values="0;120" dur="1.2s" repeatCount="indefinite" begin="0s" />
                  <animate attributeName="x1" values="30;20" dur="1.2s" repeatCount="indefinite" begin="0s" />
                  <animate attributeName="x2" values="27;17" dur="1.2s" repeatCount="indefinite" begin="0s" />
                </line>
                {/* Drop 2 */}
                <line x1="55" y1="-10" x2="52" y2="0">
                  <animate attributeName="y1" values="-10;110" dur="1s" repeatCount="indefinite" begin="0.3s" />
                  <animate attributeName="y2" values="0;120" dur="1s" repeatCount="indefinite" begin="0.3s" />
                  <animate attributeName="x1" values="55;45" dur="1s" repeatCount="indefinite" begin="0.3s" />
                  <animate attributeName="x2" values="52;42" dur="1s" repeatCount="indefinite" begin="0.3s" />
                </line>
                {/* Drop 3 */}
                <line x1="75" y1="-10" x2="72" y2="0">
                  <animate attributeName="y1" values="-10;110" dur="1.4s" repeatCount="indefinite" begin="0.7s" />
                  <animate attributeName="y2" values="0;120" dur="1.4s" repeatCount="indefinite" begin="0.7s" />
                  <animate attributeName="x1" values="75;65" dur="1.4s" repeatCount="indefinite" begin="0.7s" />
                  <animate attributeName="x2" values="72;62" dur="1.4s" repeatCount="indefinite" begin="0.7s" />
                </line>
                {/* Drop 4 */}
                <line x1="45" y1="-10" x2="42" y2="0">
                  <animate attributeName="y1" values="-10;110" dur="1.1s" repeatCount="indefinite" begin="0.5s" />
                  <animate attributeName="y2" values="0;120" dur="1.1s" repeatCount="indefinite" begin="0.5s" />
                  <animate attributeName="x1" values="45;35" dur="1.1s" repeatCount="indefinite" begin="0.5s" />
                  <animate attributeName="x2" values="42;32" dur="1.1s" repeatCount="indefinite" begin="0.5s" />
                </line>
              </g>
              
              {/* Lightning Bolt Flash */}
              <polygon points="52,15 40,48 48,48 44,80 58,44 48,44" fill={color} opacity="0" style={{ filter: `drop-shadow(0 0 6px ${color})` }}>
                <animate attributeName="opacity" values="0;0;0.9;0;0;0.9;0;0" keyTimes="0;0.45;0.47;0.5;0.85;0.87;0.9;1" dur="4.2s" repeatCount="indefinite" />
              </polygon>
            </svg>
          )}

          {/* Animated Celebration (Balloons floating up & popping) for Good/Low Risk Outcomes */}
          {outcomeType === "good" && (
            <svg style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '136px',
              height: '136px',
              zIndex: 0,
              pointerEvents: 'none',
            }} viewBox="0 0 100 100">
              {/* Balloon 1 */}
              <g>
                <animateTransform attributeName="transform" type="translate" from="0, 110" to="0, -30" dur="3.5s" repeatCount="indefinite" begin="0s" />
                <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.75;0.77" dur="3.5s" repeatCount="indefinite" begin="0s" />
                {/* Balloon shape */}
                <g transform="translate(30, 0)">
                  <ellipse cx="0" cy="0" rx="6" ry="8" fill={color} opacity="0.8" />
                  <polygon points="0,8 -3,11 3,11" fill={color} opacity="0.8" />
                  <path d="M 0,11 Q -2,18 0,24" fill="none" stroke={color} strokeWidth="0.5" opacity="0.5" />
                </g>
                {/* Pop burst effect */}
                <circle cx="30" cy="0" r="1" fill="none" stroke={color} strokeWidth="1" opacity="0">
                  <animate attributeName="r" values="1;15" dur="3.5s" repeatCount="indefinite" begin="0s" />
                  <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.74;0.75;0.85" dur="3.5s" repeatCount="indefinite" begin="0s" />
                </circle>
              </g>

              {/* Balloon 2 */}
              <g>
                <animateTransform attributeName="transform" type="translate" from="0, 110" to="0, -30" dur="4.2s" repeatCount="indefinite" begin="1.2s" />
                <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.7;0.72" dur="4.2s" repeatCount="indefinite" begin="1.2s" />
                {/* Balloon shape */}
                <g transform="translate(65, 0)">
                  <ellipse cx="0" cy="0" rx="5" ry="7" fill={color} opacity="0.8" />
                  <polygon points="0,7 -2,10 2,10" fill={color} opacity="0.8" />
                  <path d="M 0,10 Q 2,16 0,22" fill="none" stroke={color} strokeWidth="0.5" opacity="0.5" />
                </g>
                {/* Pop burst effect */}
                <circle cx="65" cy="0" r="1" fill="none" stroke={color} strokeWidth="1" opacity="0">
                  <animate attributeName="r" values="1;12" dur="4.2s" repeatCount="indefinite" begin="1.2s" />
                  <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.69;0.7;0.8" dur="4.2s" repeatCount="indefinite" begin="1.2s" />
                </circle>
              </g>

              {/* Balloon 3 */}
              <g>
                <animateTransform attributeName="transform" type="translate" from="0, 110" to="0, -30" dur="3.8s" repeatCount="indefinite" begin="2.2s" />
                <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.72;0.74" dur="3.8s" repeatCount="indefinite" begin="2.2s" />
                {/* Balloon shape */}
                <g transform="translate(48, 0)">
                  <ellipse cx="0" cy="0" rx="5.5" ry="7.5" fill={color} opacity="0.8" />
                  <polygon points="0,7.5 -2.5,10.5 2.5,10.5" fill={color} opacity="0.8" />
                  <path d="M 0,10.5 Q -1,17 0,23" fill="none" stroke={color} strokeWidth="0.5" opacity="0.5" />
                </g>
                {/* Pop burst effect */}
                <circle cx="48" cy="0" r="1" fill="none" stroke={color} strokeWidth="1" opacity="0">
                  <animate attributeName="r" values="1;14" dur="3.8s" repeatCount="indefinite" begin="2.2s" />
                  <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.71;0.72;0.82" dur="3.8s" repeatCount="indefinite" begin="2.2s" />
                </circle>
              </g>
            </svg>
          )}

          {/* Animated Futuristic Tech HUD Background for Neutral Outcomes */}
          {outcomeType === "neutral" && (
            <svg style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '136px',
              height: '136px',
              zIndex: 0,
              pointerEvents: 'none',
            }} viewBox="0 0 100 100">
              <defs>
                <filter id={`glow-${title.replace(/\s+/g, '-')}`} x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="1.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <radialGradient id={`glowGrad-${title.replace(/\s+/g, '-')}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={color} stopOpacity="0.25" />
                  <stop offset="50%" stopColor={color} stopOpacity="0.08" />
                  <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Glowing Aura */}
              <circle cx="50" cy="50" r="48" fill={`url(#glowGrad-${title.replace(/\s+/g, '-')})`} />

              {/* Outer Dotted Tech Ring (Spins Clockwise) */}
              <circle cx="50" cy="50" r="47" fill="none" stroke={color} strokeWidth="0.5" strokeDasharray="1 3" opacity="0.4">
                <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="20s" repeatCount="indefinite" />
              </circle>

              {/* Inner Dashed Tech Ring (Spins Counter-Clockwise) */}
              <circle cx="50" cy="50" r="43" fill="none" stroke={color} strokeWidth="0.5" strokeDasharray="6 8" opacity="0.3">
                <animateTransform attributeName="transform" type="rotate" from="360 50 50" to="0 50 50" dur="12s" repeatCount="indefinite" />
              </circle>

              {/* Hexagonal Tech Core in Center */}
              <polygon 
                points="50,43 56,46.5 56,53.5 50,57 44,53.5 44,46.5" 
                fill="none" 
                stroke={color} 
                strokeWidth="0.75" 
                filter={`url(#glow-${title.replace(/\s+/g, '-')})`} 
                opacity="0.8"
              >
                <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="-360 50 50" dur="25s" repeatCount="indefinite" />
              </polygon>
              
              {/* Center Pulsing Dot */}
              <circle cx="50" cy="50" r="3.5" fill={color} filter={`url(#glow-${title.replace(/\s+/g, '-')})`}>
                <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" repeatCount="indefinite" />
              </circle>

              {/* Circuit Traces Flowing Outward */}
              <g opacity="0.4" stroke={color} strokeWidth="0.5" fill="none">
                <path d="M 50 38 L 50 24 L 38 24" />
                <path d="M 50 62 L 50 76 L 62 76" />
                <path d="M 38 50 L 24 50 L 24 62" />
                <path d="M 62 50 L 76 50 L 76 38" />
              </g>

              {/* Circuit Node Endpoint Dots */}
              <circle cx="38" cy="24" r="1.5" fill={color} opacity="0.7" />
              <circle cx="62" cy="76" r="1.5" fill={color} opacity="0.7" />
              <circle cx="24" cy="62" r="1.5" fill={color} opacity="0.7" />
              <circle cx="76" cy="38" r="1.5" fill={color} opacity="0.7" />

              {/* Flowing Light Pulses along circuit traces */}
              <circle cx="50" cy="24" r="1" fill="#fff" filter={`url(#glow-${title.replace(/\s+/g, '-')})`}>
                <animate attributeName="opacity" values="0;1;0" dur="2.5s" repeatCount="indefinite" />
                <animate attributeName="cx" values="50;50;38;50" dur="2.5s" repeatCount="indefinite" />
                <animate attributeName="cy" values="38;24;24;38" dur="2.5s" repeatCount="indefinite" />
              </circle>
              
              <circle cx="50" cy="76" r="1" fill="#fff" filter={`url(#glow-${title.replace(/\s+/g, '-')})`}>
                <animate attributeName="opacity" values="0;1;0" dur="2.5s" begin="0.6s" repeatCount="indefinite" />
                <animate attributeName="cx" values="50;50;62;50" dur="2.5s" begin="0.6s" repeatCount="indefinite" />
                <animate attributeName="cy" values="62;76;76;62" dur="2.5s" begin="0.6s" repeatCount="indefinite" />
              </circle>

              <circle cx="24" cy="50" r="1" fill="#fff" filter={`url(#glow-${title.replace(/\s+/g, '-')})`}>
                <animate attributeName="opacity" values="0;1;0" dur="2.5s" begin="1.2s" repeatCount="indefinite" />
                <animate attributeName="cx" values="38;24;24;38" dur="2.5s" begin="1.2s" repeatCount="indefinite" />
                <animate attributeName="cy" values="50;50;62;50" dur="2.5s" begin="1.2s" repeatCount="indefinite" />
              </circle>

              <circle cx="76" cy="50" r="1" fill="#fff" filter={`url(#glow-${title.replace(/\s+/g, '-')})`}>
                <animate attributeName="opacity" values="0;1;0" dur="2.5s" begin="1.8s" repeatCount="indefinite" />
                <animate attributeName="cx" values="62;76;76;62" dur="2.5s" begin="1.8s" repeatCount="indefinite" />
                <animate attributeName="cy" values="50;50;38;50" dur="2.5s" begin="1.8s" repeatCount="indefinite" />
              </circle>
            </svg>
          )}

          <svg className="gauge-svg" width="120" height="120" style={{ position: 'relative', zIndex: 2 }}>
            <circle className="gauge-bg" cx="60" cy="60" r={radius} />
            <circle 
              className="gauge-fill" 
              cx="60" 
              cy="60" 
              r={radius} 
              stroke={color}
              strokeDasharray={circumference}
              style={{
                strokeDashoffset,
                transition: 'stroke-dashoffset 1.8s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
            />
          </svg>
          <div className="gauge-val" style={{ color: color, zIndex: 3 }}>
            {title === "AI Dependency Score" ? `${score}%` : (isUsageType ? (level === 'Dependent' ? 'Critical' : (level === 'Smart User' ? 'Optimal' : 'Inactive')) : displayLevel)}
          </div>
        </div>
        <span className="metric-name" style={{ position: 'relative', zIndex: 1 }}>{title}</span>
        <span className="metric-status" style={{ color: color, position: 'relative', zIndex: 1 }}>
          {displayLevel}
        </span>
      </div>
    );
  };

  return (
    <div className="results-card fade-in">
      <div className="results-header">
        <div>
          <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>Diagnostic Outcomes</h2>
          <p style={{ color: 'var(--text-secondary)' }}>AI Dependency and psychological career risk metrics</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button 
            className="btn" 
            onClick={handleShareWhatsApp}
            style={{ 
              background: '#25D366', 
              color: 'white', 
              border: 'none', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              cursor: 'pointer',
              fontWeight: 700,
              boxShadow: '0 4px 12px rgba(37, 211, 102, 0.25)',
              padding: '10px 16px',
              borderRadius: '8px',
              fontSize: '0.9rem',
              transition: 'all 0.2s ease'
            }}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.835-14.74c-.213-.474-.437-.483-.64-.491-.166-.007-.356-.007-.545-.007-.189 0-.498.071-.759.356-.261.285-1.01 1.01-1.01 2.457 0 1.448 1.047 2.846 1.192 3.037.145.19 2.02 3.195 4.966 4.417.702.291 1.25.465 1.677.599.704.223 1.346.191 1.854.115.567-.085 1.745-.712 1.994-1.399.248-.687.248-1.277.173-1.399-.075-.121-.275-.19-.567-.333-.292-.143-1.745-.862-2.015-.961-.27-.099-.467-.148-.665.148-.198.297-.77 1.01-.944 1.21-.173.198-.347.223-.64.08-.292-.143-1.234-.455-2.35-1.448-.868-.774-1.455-1.73-1.625-2.015-.173-.292-.018-.45.129-.594.132-.13.292-.34.437-.51.145-.17.193-.29.29-.483.097-.19.048-.356-.024-.498-.073-.142-.64-1.572-.888-2.146z"/>
            </svg>
            Share Results
          </button>
          
          <button className="btn btn-secondary" onClick={handleDownloadPdf} disabled={downloadingPdf}>
            <FileText size={16} /> {downloadingPdf ? 'Downloading...' : 'PDF Report'}
          </button>
          
          <button className="btn btn-secondary" onClick={onReset}>
            <RefreshCw size={16} /> Retake Test
          </button>
        </div>
      </div>

      {/* Gauges Grid */}
      <div className="results-grid">
        {renderGauge("AI Dependency Score", AI_Dependency_Score, false, AI_Usage_Type)}
        {renderGauge("Burnout Risk Predictor", Burnout_Risk_Level)}
        {renderGauge("Career Danger Threat", Career_Risk_Level)}
      </div>

      {/* Submitted Profile Parameters */}
      <div className="glass-card" style={{ padding: '24px', marginBottom: '30px' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Brain size={18} style={{ color: 'var(--accent-cyan)' }} /> Submitted Profile Parameters
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          {/* Card for Academic info */}
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-glass)', borderRadius: '10px', padding: '16px' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '8px' }}>Academic Metrics</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>GPA / CGPA</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{Academic_Performance_GPA?.toFixed(2)} / {GPA_Scale || (Academic_Performance_GPA > 4.0 ? 10 : 4)}.0</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Field of Study</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{Field_of_Study}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Study Hours / Day</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{Study_Hours_Per_Day?.toFixed(1)}h</span>
              </div>
            </div>
          </div>

          {/* Card for Time & Sleep info */}
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-glass)', borderRadius: '10px', padding: '16px' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '8px' }}>Sleep & Recovery</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Sleep Duration</span>
                <span style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>🌙 {Sleep_Hours_Per_Night} Hours</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Burnout Frequency</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{Burnout_Symptom_Frequency}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Age / Gender</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{Age} / {Gender}</span>
              </div>
            </div>
          </div>

          {/* Card for AI Tools usage */}
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-glass)', borderRadius: '10px', padding: '16px' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '8px' }}>AI Interaction</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>AI Usage / Day</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{AI_Usage_Hours_Per_Day?.toFixed(1)}h</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Primary Purpose</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{AI_Purpose}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Complexity Outsourced</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{Task_Complexity_Delegated}%</span>
              </div>
            </div>
          </div>

          {/* Card for Cognitive Metrics */}
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-glass)', borderRadius: '10px', padding: '16px' }}>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '8px' }}>Cognitive Effort</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>AI Dependency Score</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{AI_Dependency_Score} / 100</span>
                </div>
                <div style={{ width: '100%', height: '4px', background: 'rgba(255, 255, 255, 0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{
                    width: animate ? `${AI_Dependency_Score}%` : '0%',
                    height: '100%',
                    background: 'linear-gradient(90deg, var(--accent-purple), var(--accent-rose))',
                    transition: 'width 1.8s cubic-bezier(0.4, 0, 0.2, 1)',
                    borderRadius: '2px'
                  }} />
                </div>
              </div>
              
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Cognitive Effort</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{Cognitive_Effort_Score} / 10</span>
                </div>
                <div style={{ width: '100%', height: '4px', background: 'rgba(255, 255, 255, 0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{
                    width: animate ? `${Cognitive_Effort_Score * 10}%` : '0%',
                    height: '100%',
                    background: 'linear-gradient(90deg, var(--accent-yellow), var(--accent-sunset, #ea580c))',
                    transition: 'width 1.8s cubic-bezier(0.4, 0, 0.2, 1)',
                    borderRadius: '2px'
                  }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Learning Rate</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{Self_Reported_Learning_Rate} / 10</span>
                </div>
                <div style={{ width: '100%', height: '4px', background: 'rgba(255, 255, 255, 0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{
                    width: animate ? `${Self_Reported_Learning_Rate * 10}%` : '0%',
                    height: '100%',
                    background: 'linear-gradient(90deg, var(--accent-green), var(--primary))',
                    transition: 'width 1.8s cubic-bezier(0.4, 0, 0.2, 1)',
                    borderRadius: '2px'
                  }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Risk Factors Breakdown */}
      {(() => {
        const activeThreats = Risk_Factors ? Risk_Factors.filter(
          factor => !factor.toLowerCase().includes("optimal balance")
        ) : [];

        if (activeThreats.length > 0) {
          return (
            <div className="factors-section active-threats">
              <h3 className="factors-title" style={{ marginBottom: '16px' }}>
                <ShieldAlert size={18} style={{ color: 'var(--accent-rose)' }} /> Primary Diagnostic Risk Factors
              </h3>
              <div className="risk-factors-grid">
                {activeThreats.map((factor, idx) => {
                  const cardData = getFactorCardData(factor);
                  const IconComp = iconMap[cardData.icon] || AlertTriangle;
                  return (
                    <div key={idx} className={`risk-factor-card ${cardData.colorClass}-threat`}>
                      <div className="risk-card-header">
                        <span className="risk-card-title">{cardData.title}</span>
                        <div className="risk-card-icon-container">
                          <IconComp size={18} />
                        </div>
                      </div>
                      <div className="risk-card-body">
                        {cardData.desc}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        } else {
          return (
            <div className="factors-section no-threats">
              <h3 className="factors-title" style={{ color: 'var(--accent-green)', marginBottom: '12px' }}>
                <CheckCircle size={18} style={{ color: 'var(--accent-green)' }} /> Diagnostic Status
              </h3>
              <div className="no-threats-card">
                <div className="no-threats-icon-container">
                  <CheckCircle size={28} />
                </div>
                <h4 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 700 }}>
                  No Critical Threat Vectors Identified
                </h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '480px', margin: 0 }}>
                  Your metrics reflect an optimal balance of study hours, cognitive stimulation, and restorative sleep. Keep up the high cognitive effort!
                </p>
              </div>
            </div>
          );
        }
      })()}

      {/* Recommended Next Actions */}
      <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '4px', color: 'var(--text-primary)' }}>Recovery Plan Ready</h4>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>We have compiled a 30-day cognitive rebuilding plan for your profile</p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={onViewAlerts}>
            Alert Center
          </button>
          <button className="btn btn-primary" onClick={onViewRecovery} style={{ background: 'var(--accent-green)', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)' }}>
            Start 30-Day Plan <ArrowRight size={16} />
          </button>
        </div>
      </div>
      
      {/* Critical Alert Warning Popup */}
      {showCriticalAlert && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(10px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999,
          padding: '20px'
        }}>
          <div className="glass-card fade-in" style={{
            width: '100%', maxWidth: '480px', padding: '32px',
            border: '1px solid rgba(244, 63, 94, 0.25)', borderRadius: '20px',
            boxShadow: '0 20px 50px rgba(244, 63, 94, 0.15)',
            textAlign: 'center',
            background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(244, 63, 94, 0.05))',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: '64px', height: '64px', borderRadius: '50%',
              background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)',
              color: 'var(--accent-rose)', margin: '0 auto 20px',
              animation: 'pulseGlow 2s infinite'
            }}>
              <ShieldAlert size={32} />
            </div>
            
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              Critical AI Dependency Alert!
            </h3>
            
            <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '24px' }}>
              Your AI Dependency Score is <strong style={{ color: 'var(--accent-rose)', fontSize: '1.1rem' }}>{AI_Dependency_Score}%</strong>, which exceeds the critical threshold of <strong>80%</strong>. This indicates a high level of reliance on generative tools, risking cognitive decay and learning retention.
            </p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button 
                className="btn btn-primary" 
                onClick={() => {
                  setShowCriticalAlert(false);
                  onViewAlerts();
                }}
                style={{ 
                  background: 'var(--accent-rose)', 
                  boxShadow: '0 4px 14px rgba(244, 63, 94, 0.35)',
                  width: '100%',
                  padding: '12px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Go to Alert Center
              </button>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowCriticalAlert(false)}
                style={{ 
                  width: '100%',
                  padding: '12px',
                  cursor: 'pointer'
                }}
              >
                Dismiss Warning
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
