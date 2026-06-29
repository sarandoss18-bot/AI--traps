import React from 'react';

export default function WorkspaceBackground({ theme, predictions }) {
  const isCritical = predictions && (
    predictions.Burnout_Risk_Level === 'High' || 
    predictions.Career_Risk_Level === 'High' || 
    predictions.AI_Usage_Type === 'Dependent'
  );

  return (
    <div className={`workspace-decorations ${isCritical ? 'risk-critical' : ''}`}>
      {/* 1. Neural Brain (Top Left) */}
      <div className="decor-item decor-ai-brain" style={{ left: '5%', top: '8%', animationName: 'float-b' }}>
        <svg width="110" height="110" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M50 15 C32 15 22 28 22 46 C22 58 30 68 36 72 L42 82 H50 Z" />
          <path d="M50 15 C68 15 78 28 78 46 C78 58 70 68 64 72 L58 82 H50 Z" />
          <path d="M50 30 H32 M50 42 H26 M50 54 H35 M50 66 H28 M50 36 H68 M50 48 H74 M50 60 H65 M50 70 H72" />
          <path d="M50 15 V82" strokeDasharray="3 3" />
          <circle cx="32" cy="30" r="3" fill="currentColor" />
          <circle cx="26" cy="42" r="3" fill="currentColor" />
          <circle cx="35" cy="54" r="3" fill="currentColor" />
          <circle cx="68" cy="36" r="3" fill="currentColor" />
          <circle cx="74" cy="48" r="3" fill="currentColor" />
          <circle cx="65" cy="60" r="3" fill="currentColor" />
        </svg>
      </div>

      {/* 2. AI Microprocessor / Chip (Bottom Left) */}
      <div className="decor-item decor-ai-chip" style={{ left: '6%', bottom: '8%', animationName: 'float-a' }}>
        <svg width="120" height="120" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.2">
          <rect x="20" y="20" width="60" height="60" rx="6" />
          <rect x="32" y="32" width="36" height="36" rx="3" strokeDasharray="4 2" />
          <path d="M 50 20 V 32 M 50 68 V 80 M 20 50 H 32 M 68 50 H 80" />
          <path d="M 38 20 V 32 M 38 68 V 80 M 62 20 V 32 M 62 68 V 80" />
          <path d="M 20 38 H 32 M 68 38 H 80 M 20 62 H 32 M 68 62 H 80" />
          <path d="M 10 38 H 20 M 10 50 H 20 M 10 62 H 20 M 80 38 H 90 M 80 50 H 90 M 80 62 H 90" />
          <path d="M 38 10 V 20 M 50 10 V 20 M 62 10 V 20 M 38 80 V 90 M 50 80 V 90 M 62 80 V 90" />
          <circle cx="50" cy="50" r="6" />
        </svg>
      </div>

      {/* 3. AI Chatbot Sphere / Entity (Top Right) */}
      <div className="decor-item decor-ai-bot" style={{ right: '7%', top: '8%', animationName: 'float-c' }}>
        <svg width="105" height="105" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="50" cy="50" r="45" strokeDasharray="6 4" />
          <rect x="25" y="30" width="50" height="38" rx="10" />
          <path d="M 25 49 H 18 M 75 49 H 82" />
          <circle cx="16" cy="49" r="2.5" fill="currentColor" />
          <circle cx="84" cy="49" r="2.5" fill="currentColor" />
          <path d="M 50 30 V 20" />
          <circle cx="50" cy="18" r="3.5" fill="currentColor" />
          <circle cx="40" cy="46" r="4.5" fill="currentColor" />
          <circle cx="60" cy="46" r="4.5" fill="currentColor" />
          <path d="M 38 58 Q 50 66 62 58" strokeLinecap="round" />
        </svg>
      </div>

      {/* 4. Connected Database Cloud Nodes (Bottom Right) */}
      <div className="decor-item decor-ai-db" style={{ right: '6%', bottom: '8%', animationName: 'float-d' }}>
        <svg width="125" height="125" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.2">
          <rect x="35" y="15" width="30" height="18" rx="3" />
          <line x1="35" y1="21" x2="65" y2="21" />
          <line x1="35" y1="27" x2="65" y2="27" />
          <circle cx="41" cy="24" r="1.5" fill="currentColor" />
          <circle cx="47" cy="24" r="1.5" fill="currentColor" />
          
          <rect x="15" y="55" width="30" height="18" rx="3" />
          <line x1="15" y1="61" x2="45" y2="61" />
          <line x1="15" y1="67" x2="45" y2="67" />
          <circle cx="21" cy="64" r="1.5" fill="currentColor" />
          <circle cx="27" cy="64" r="1.5" fill="currentColor" />

          <rect x="55" y="55" width="30" height="18" rx="3" />
          <line x1="55" y1="61" x2="85" y2="61" />
          <line x1="55" y1="67" x2="85" y2="67" />
          <circle cx="61" cy="64" r="1.5" fill="currentColor" />
          <circle cx="67" cy="64" r="1.5" fill="currentColor" />
          
          <path d="M 50 33 V 45 M 30 55 V 45 H 70 V 55" strokeDasharray="3 3" />
          <circle cx="50" cy="45" r="2.5" fill="currentColor" />
        </svg>
      </div>

      {/* 5. AI Developer Code Terminal (Mid Left) */}
      <div className="decor-item decor-ai-code" style={{ left: '4%', top: '42%', animationName: 'float-c' }}>
        <svg width="105" height="95" viewBox="0 0 100 90" fill="none" stroke="currentColor" strokeWidth="1.2">
          <rect x="15" y="15" width="70" height="60" rx="5" />
          <line x1="15" y1="30" x2="85" y2="30" />
          <circle cx="23" cy="22" r="2" fill="currentColor" />
          <circle cx="31" cy="22" r="2" fill="currentColor" />
          <circle cx="39" cy="22" r="2" fill="currentColor" />
          <path d="M 25 45 L 32 50 L 25 55" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="38" y1="55" x2="52" y2="55" strokeWidth="2" strokeLinecap="round" />
          <path d="M 80 25 L 90 20 M 80 65 L 92 70" strokeDasharray="2 2" />
          <circle cx="90" cy="20" r="3" fill="currentColor" />
          <circle cx="92" cy="70" r="3" fill="currentColor" />
        </svg>
      </div>

      {/* 6. Synaptic Network Nodes (Mid Right) */}
      <div className="decor-item decor-ai-network" style={{ right: '5%', top: '44%', animationName: 'float-b' }}>
        <svg width="120" height="120" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="50" cy="50" r="8" strokeDasharray="2 2" />
          <circle cx="50" cy="50" r="3" fill="currentColor" />
          <circle cx="25" cy="30" r="4.5" fill="currentColor" />
          <circle cx="75" cy="28" r="4.5" fill="currentColor" />
          <circle cx="30" cy="75" r="4.5" fill="currentColor" />
          <circle cx="70" cy="72" r="4.5" fill="currentColor" />
          <line x1="50" y1="50" x2="25" y2="30" />
          <line x1="50" y1="50" x2="75" y2="28" />
          <line x1="50" y1="50" x2="30" y2="75" />
          <line x1="50" y1="50" x2="70" y2="72" />
          <path d="M 25 30 H 75" strokeDasharray="3 3" />
          <path d="M 75 28 V 72" strokeDasharray="3 3" />
          <path d="M 70 72 H 30" strokeDasharray="3 3" />
          <path d="M 30 75 V 30" strokeDasharray="3 3" />
        </svg>
      </div>

      {/* Binary Stream / AI Data Column (Mid Left Bottom) */}
      <div className="decor-item tech-binary" style={{ left: '12%', bottom: '5%', fontFamily: 'var(--mono)', fontSize: '0.65rem', lineHeight: '1.4', width: '60px' }}>
        <div className="binary-stream">
          <div>01001001</div>
          <div>01000001</div>
          <div>01010100</div>
          <div>01010010</div>
          <div>01000001</div>
          <div>01010000</div>
          <div>01010011</div>
        </div>
      </div>
    </div>
  );
}
