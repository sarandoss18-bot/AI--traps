import React, { useState, useEffect } from 'react';
import { Check, Award, Moon, Zap, BookOpen, Briefcase, Target, Plus, Trash2 } from 'lucide-react';

export default function RecoveryPlan({ predictions, user, backendUrl }) {
  const { AI_Usage_Type, Burnout_Risk_Level, Career_Risk_Level } = predictions;
  const [activeTab, setActiveTab] = useState('phase1');

  // Goals State
  const [goals, setGoals] = useState([]);
  const [loadingGoals, setLoadingGoals] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState(2.0);
  const [showAddGoal, setShowAddGoal] = useState(false);

  const studentId = user?.student_id || 'anonymous';

  // Load checked tasks and predictions signature from localStorage on mount
  const [checkedTasks, setCheckedTasks] = useState(() => {
    try {
      const savedTasks = localStorage.getItem(`recovery_tasks_${studentId}`);
      const savedPreds = localStorage.getItem(`recovery_preds_sig_${studentId}`);
      const currentPredsSig = `${AI_Usage_Type}_${Burnout_Risk_Level}_${Career_Risk_Level}`;
      
      if (savedPreds === currentPredsSig && savedTasks) {
        return JSON.parse(savedTasks);
      }
    } catch (e) {
      console.warn("Error loading checked tasks from cache:", e);
    }
    return {};
  });

  // Save checked tasks and signature when they change
  useEffect(() => {
    try {
      localStorage.setItem(`recovery_tasks_${studentId}`, JSON.stringify(checkedTasks));
      localStorage.setItem(`recovery_preds_sig_${studentId}`, `${AI_Usage_Type}_${Burnout_Risk_Level}_${Career_Risk_Level}`);
    } catch (e) {
      console.warn("Error saving checked tasks to cache:", e);
    }
  }, [checkedTasks, studentId, AI_Usage_Type, Burnout_Risk_Level, Career_Risk_Level]);

  // Helper to format today's date
  const getTodayDateString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayStr = getTodayDateString();

  // Load goals
  useEffect(() => {
    const fetchGoals = async () => {
      setLoadingGoals(true);
      if (studentId !== 'anonymous' && backendUrl) {
        try {
          const res = await fetch(`${backendUrl}/api/goals/${studentId}?date=${todayStr}`);
          if (res.ok) {
            const data = await res.json();
            if (data.success && data.goals && data.goals.length > 0) {
              setGoals(data.goals);
              localStorage.setItem(`goals_${studentId}_${todayStr}`, JSON.stringify(data.goals));
              setLoadingGoals(false);
              return;
            }
          }
        } catch (err) {
          console.warn("Goals API offline, loading from local fallback storage...", err);
        }
      }
      
      // Local Storage Fallback
      const saved = localStorage.getItem(`goals_${studentId}_${todayStr}`);
      if (saved) {
        setGoals(JSON.parse(saved));
      } else {
        // Default seed goals
        const defaultGoals = [
          { id: 'local_def_study', student_id: studentId, title: 'Independent Study Time', target_val: 4.0, current_val: 0.0, completed: false, date: todayStr },
          { id: 'local_def_sleep', student_id: studentId, title: 'Screen-Free Sleep Duration', target_val: 8.0, current_val: 0.0, completed: false, date: todayStr }
        ];
        setGoals(defaultGoals);
        localStorage.setItem(`goals_${studentId}_${todayStr}`, JSON.stringify(defaultGoals));
      }
      setLoadingGoals(false);
    };

    fetchGoals();
  }, [backendUrl, studentId, todayStr]);

  const handleAddGoal = async (e) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;

    const newGoalObj = {
      student_id: studentId,
      title: newGoalTitle.trim(),
      target_val: parseFloat(newGoalTarget),
      current_val: 0.0,
      completed: false,
      date: todayStr
    };

    let backendSuccess = false;

    if (studentId !== 'anonymous' && backendUrl) {
      try {
        const res = await fetch(`${backendUrl}/api/goals`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newGoalObj)
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            const updated = [...goals, data.goal];
            setGoals(updated);
            localStorage.setItem(`goals_${studentId}_${todayStr}`, JSON.stringify(updated));
            setNewGoalTitle('');
            setShowAddGoal(false);
            backendSuccess = true;
          }
        }
      } catch (err) {
        console.warn("Goals API offline, fallback saving goal locally...", err);
      }
    }

    if (!backendSuccess) {
      const localGoal = { ...newGoalObj, id: 'local_' + Date.now() };
      const updated = [...goals, localGoal];
      setGoals(updated);
      localStorage.setItem(`goals_${studentId}_${todayStr}`, JSON.stringify(updated));
      setNewGoalTitle('');
      setShowAddGoal(false);
    }
  };

  const handleUpdateGoal = async (goalId, updates) => {
    const updatedGoals = goals.map(g => {
      if (g.id === goalId) {
        const updated = { ...g, ...updates };
        if (updates.current_val !== undefined) {
          updated.completed = updated.current_val >= updated.target_val;
        }
        return updated;
      }
      return g;
    });

    setGoals(updatedGoals);
    localStorage.setItem(`goals_${studentId}_${todayStr}`, JSON.stringify(updatedGoals));

    const goalToUpdate = updatedGoals.find(g => g.id === goalId);

    if (studentId !== 'anonymous' && !String(goalId).startsWith('local_') && backendUrl) {
      try {
        const payload = {
          current_val: goalToUpdate.current_val,
          completed: goalToUpdate.completed
        };
        const res = await fetch(`${backendUrl}/api/goals/${goalId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) {
          console.warn("Backend update failed, kept local changes.");
        }
      } catch (err) {
        console.warn("Goals API offline, keeping local updates...", err);
      }
    }
  };

  const handleDeleteGoal = async (goalId) => {
    const updatedGoals = goals.filter(g => g.id !== goalId);
    setGoals(updatedGoals);
    localStorage.setItem(`goals_${studentId}_${todayStr}`, JSON.stringify(updatedGoals));

    if (studentId !== 'anonymous' && !String(goalId).startsWith('local_') && backendUrl) {
      try {
        const res = await fetch(`${backendUrl}/api/goals/${goalId}`, {
          method: 'DELETE'
        });
        if (!res.ok) {
          console.warn("Backend deletion failed, kept local deletion.");
        }
      } catch (err) {
        console.warn("Goals API offline, keeping local deletion...", err);
      }
    }
  };

  // Construct tasks list based on student type
  const getPlanPhases = () => {
    // Normalize Career Risk Level (could be category like 'High' or numeric string/number like '85.0')
    let resolvedCareerRisk = Career_Risk_Level;
    const careerNum = Number(Career_Risk_Level);
    if (!isNaN(careerNum) && careerNum > 0) {
      if (careerNum >= 70) resolvedCareerRisk = 'High';
      else if (careerNum >= 35) resolvedCareerRisk = 'Medium';
      else resolvedCareerRisk = 'Low';
    }

    const phases = {
      phase1: {
        title: "Days 1-5",
        subtitle: AI_Usage_Type === 'Dependent' ? "Cognitive Detox & Sleep Reset" : "Boundaries & Sleep Hygiene",
        tasks: []
      },
      phase2: {
        title: "Days 6-15",
        subtitle: AI_Usage_Type === 'Dependent' ? "Deep Focus & Hydration" : "Focus Sprints & Nutrition",
        tasks: []
      },
      phase3: {
        title: "Days 16-30",
        subtitle: "Active Recall & Consolidation",
        tasks: []
      },
      supplemental: {
        title: "Health & Career",
        subtitle: "System Optimization",
        tasks: []
      }
    };

    if (AI_Usage_Type === 'Dependent') {
      phases.phase1.tasks = [
        { id: 'd1_1', title: "Commit to Paper Brainstorming", desc: "Spend 15 minutes drafting outline/logic on physical paper before starting any script or essay." },
        { id: 'd1_2', title: "8-Hour Circadian Alignment", desc: "Stop digital screens 60 minutes before bed. Maintain a consistent bedtime to trigger melatonin synthesis." },
        { id: 'd1_3', title: "Brain-Boosting Omega-3 Breakfast", desc: "Eat walnuts, chia seeds, or eggs to support dopamine levels and enhance neuroplasticity." }
      ];
      phases.phase2.tasks = [
        { id: 'd2_1', title: "Study-Before-Search Routine", desc: "Spend 20 minutes solving study blocks or errors manually using textbooks/docs before checking search engines." },
        { id: 'd2_2', title: "3-Liter Hydration Schedule", desc: "Keep a water bottle at your desk and drink 3 liters of water daily to prevent mental fatigue and headaches." },
        { id: 'd2_3', title: "Anti-Inflammatory Nutrition", desc: "Eat green leafy vegetables, lean proteins, and berries for lunch to avoid insulin spikes and mid-day brain fog." }
      ];
      phases.phase3.tasks = [
        { id: 'd3_1', title: "Active Recall Whiteboard Sessions", desc: "Sketch concept diagrams and explain topics from memory on a physical board without any search assists." },
        { id: 'd3_2', title: "Magnesium-Rich Sleep Routine", desc: "Consume magnesium-rich foods like pumpkin seeds, spinach, or almonds at dinner to promote muscle relaxation and deep sleep." },
        { id: 'd3_3', title: "Zero-AI Independent Project", desc: "Complete a mini-project or write a 500-word analysis purely from memory and books to rebuild synapses." }
      ];
    } else if (AI_Usage_Type === 'Smart User') {
      phases.phase1.tasks = [
        { id: 's1_1', title: "Official Documentation Study", desc: "Rely on official manual pages instead of auto-prompt completions to rebuild critical reading skills." },
        { id: 's1_2', title: "45-Minute Screen Detox", desc: "Switch off all laptops and phones 45 minutes before sleep to restore healthy sleep architecture." },
        { id: 's1_3', title: "Morning Hydration Kickstart", desc: "Drink 500ml of water right after waking up to reactivate neural processing speeds." }
      ];
      phases.phase2.tasks = [
        { id: 's2_1', title: "90-Minute AI-Free Focus Sprint", desc: "Dedicate a solid 90-minute block to manual creation, relying purely on compile logs and logical thinking." },
        { id: 's2_2', title: "Antioxidant Memory Break", desc: "Snack on a cup of blueberries or dark grapes to boost cerebral blood flow and memory retention." },
        { id: 's2_3', title: "Sleep Cycle Optimization", desc: "Plan bedtime to match 5 complete sleep cycles (7.5 hours of sleep) for optimal daytime alertness." }
      ];
      phases.phase3.tasks = [
        { id: 's3_1', title: "Whiteboard Architecture Design", desc: "Design a system layout or flowchart on paper. Verify performance and logic manually." },
        { id: 's3_2', title: "Serotonin-Boosting Nutrition", desc: "Add fermented foods (yogurt, kefir) or bananas to your diet to support gut health and serotonin production." },
        { id: 's3_3', title: "Weekend Sleep Consistency", desc: "Go to bed and wake up at the same time on weekends to keep your biological clock in sync." }
      ];
    } else { // Non-User
      phases.phase1.tasks = [
        { id: 'n1_1', title: "Feynman Explanation Technique", desc: "Explain complex topics aloud as if teaching a child. Identify gaps in your memory manually." },
        { id: 'n1_2', title: "Warm Bath Wind-Down", desc: "Take a warm shower or do deep breathing exercises 30 minutes before sleep to signal sleep readiness." },
        { id: 'n1_3', title: "Healthy Fats for Brain Structure", desc: "Eat avocados, olive oil, and nuts during the day to supply fatty acids essential for brain structure." }
      ];
      phases.phase2.tasks = [
        { id: 'n2_1', title: "Logical Code Tracing", desc: "Step through logic, equations, or script pathways manually line-by-line to boost analytical focus." },
        { id: 'n2_2', title: "Low-Glycemic Energy Fuel", desc: "Switch to complex carbs (oats, quinoa) to maintain stable glucose levels and avoid cognitive energy crashes." },
        { id: 'n2_3', title: "Sleep Environment Optimization", desc: "Make your bedroom completely dark, silent, and cool (around 18°C) to maximize REM sleep quality." }
      ];
      phases.phase3.tasks = [
        { id: 'n3_1', title: "Visual Mind-Mapping", desc: "Create detailed physical sketches mapping how different sections of your study curriculum link together." },
        { id: 'n3_2', title: "High-Quality Amino Acid Diet", desc: "Ensure adequate intake of protein (eggs, legumes, fish) to provide the precursors needed for neurotransmitters." },
        { id: 'n3_3', title: "8-Hour Deep Sleep Preservation", desc: "Secure a full 8 hours of sleep to completely flush out metabolic waste from your brain." }
      ];
    }

    // Burnout supplementary tasks
    if (Burnout_Risk_Level === 'High' || Burnout_Risk_Level === 'Medium') {
      phases.supplemental.tasks.push(
        { id: 'b_1', title: "20-20-20 Visual Rest", desc: "Every 20 minutes of screen time, look at something 20 feet away for 20 seconds to prevent sensory overload." },
        { id: 'b_2', title: "Chamomile & Screen-Free Wind-Down", desc: "Drink a cup of caffeine-free chamomile tea and avoid devices for 1 hour before sleeping." },
        { id: 'b_3', title: "8-Hour Sleep Restoration", desc: "Maintain a strict 8-hour sleep window in a completely dark room to repair brain cells and alleviate burnout." },
        { id: 'b_4', title: "Nutrient-Dense Brain Snacks", desc: "Replace junk food with raw almonds, walnuts, or dark chocolate (70%+) to supply flavonoids for mental stamina." }
      );
    }

    // Career risk tasks
    if (resolvedCareerRisk === 'High' || resolvedCareerRisk === 'Medium') {
      phases.supplemental.tasks.push(
        { id: 'c_1', title: "Simulated Whiteboard Interview", desc: "Do a 45-minute technical/business drill on a physical whiteboard with zero internet or AI access." },
        { id: 'c_2', title: "Build Portfolio Proof", desc: "Add a project to your Github/Portfolio with a section in the README explaining your independent design choices." }
      );
    }

    // If no supplemental tasks were added
    if (phases.supplemental.tasks.length === 0) {
      phases.supplemental.tasks.push(
        { id: 'c_ok', title: "Excellence Preservation", desc: "Continue participating in coding hackathons, student clubs, and mock interviews to maintain job-readiness." }
      );
    }

    return phases;
  };

  const phases = getPlanPhases();

  const toggleTask = (id) => {
    setCheckedTasks(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const getProgress = (tasks) => {
    if (!tasks || tasks.length === 0) return 0;
    const completed = tasks.filter(t => checkedTasks[t.id]).length;
    return Math.round((completed / tasks.length) * 100);
  };

  const currentPhase = phases[activeTab];
  const progress = currentPhase ? getProgress(currentPhase.tasks) : 0;

  // Calculate progress for each phase
  const getPhaseProgress = (phaseKey) => {
    if (phaseKey === 'goals') {
      const completedGoals = goals.filter(g => g.completed).length;
      return goals.length > 0 ? Math.round((completedGoals / goals.length) * 100) : 0;
    }
    const phaseTasks = phases[phaseKey]?.tasks || [];
    if (phaseTasks.length === 0) return 0;
    const completed = phaseTasks.filter(t => checkedTasks[t.id]).length;
    return Math.round((completed / phaseTasks.length) * 100);
  };

  const checkpoints = [
    { key: 'phase1', label: 'Detox & Sleep', days: 'Days 1-5', icon: Moon, accent: 'var(--accent-purple)', glow: 'rgba(168, 85, 247, 0.25)' },
    { key: 'phase2', label: 'Focus & Diet', days: 'Days 6-15', icon: Zap, accent: 'var(--accent-green)', glow: 'rgba(16, 185, 129, 0.25)' },
    { key: 'phase3', label: 'Recall & Independence', days: 'Days 16-30', icon: BookOpen, accent: 'var(--accent-yellow)', glow: 'rgba(245, 158, 11, 0.25)' },
    { key: 'supplemental', label: 'Career Optimization', days: 'Extra Phase', icon: Briefcase, accent: 'var(--accent-rose)', glow: 'rgba(244, 63, 94, 0.25)' },
    { key: 'goals', label: 'Self-Regulation', days: 'Daily Tracker', icon: Target, accent: 'var(--accent-cyan)', glow: 'rgba(6, 182, 212, 0.25)' }
  ];

  return (
    <div className="fade-in">
      <div className="content-header" style={{ textAlign: 'center', marginBottom: '36px' }}>
        <h1 className="content-title" style={{ display: 'inline-block' }}>Personalized 30-Day Recovery Hub</h1>
        <p className="content-subtitle">Interactive Cognitive Rehabilitation & Habit Regulation Roadmap</p>
      </div>

      {/* Gamified Roadmap Skill-Tree */}
      <div className="roadmap-wrapper">
        <div className="roadmap-container">
          {checkpoints.map((cp, idx) => {
            const progressVal = getPhaseProgress(cp.key);
            const isActive = activeTab === cp.key;
            const isCompleted = progressVal === 100;
            const IconComponent = cp.icon;
            const hasNext = idx < checkpoints.length - 1;

            const radius = 26;
            const circumference = 2 * Math.PI * radius;
            const strokeDashoffset = circumference - (progressVal / 100) * circumference;

            return (
              <React.Fragment key={cp.key}>
                <div 
                  className={`roadmap-node-container ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
                  style={{
                    '--node-accent': cp.accent,
                    '--node-glow': cp.glow
                  }}
                >
                  <div className="node-ring-wrapper">
                    <svg className="node-progress-svg" width="68" height="68">
                      <circle className="node-progress-bg" cx="34" cy="34" r={radius} />
                      <circle 
                        className="node-progress-fill" 
                        cx="34" 
                        cy="34" 
                        r={radius} 
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                      />
                    </svg>
                    <button
                      type="button"
                      className={`roadmap-node ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
                      onClick={() => setActiveTab(cp.key)}
                      aria-label={`Go to ${cp.label}`}
                    >
                      <IconComponent size={22} className="node-icon" />
                    </button>
                    {isCompleted && (
                      <div className="node-badge-check">
                        <Check size={10} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                  <div className="node-info" onClick={() => setActiveTab(cp.key)}>
                    <span className="node-days">{cp.days}</span>
                    <span className="node-label">{cp.label}</span>
                    <span className="node-percentage">{progressVal}%</span>
                  </div>
                </div>
                {hasNext && (
                  <div className={`roadmap-connector ${isCompleted ? 'active' : ''}`} style={{ '--node-accent': cp.accent }}>
                    <div className="connector-progress" style={{ width: `${progressVal}%`, background: cp.accent }}></div>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main Quest Details Panel */}
      <div className="roadmap-content-panel">
        {activeTab === 'goals' ? (
          <div className="glass-card quest-panel">
            <div className="quest-panel-header">
              <div>
                <h3 className="quest-panel-title">
                  <Target size={22} style={{ color: 'var(--accent-cyan)', marginRight: '8px' }} />
                  Daily Self-Regulation Quests
                </h3>
                <p className="quest-panel-desc">
                  Maintain your daily habits to rebuild independent learning and rest structures.
                </p>
              </div>
              <button 
                type="button"
                className="btn btn-primary btn-quest-action"
                onClick={() => setShowAddGoal(!showAddGoal)}
              >
                {showAddGoal ? 'Cancel' : (
                  <>
                    <Plus size={16} style={{ marginRight: '6px' }} />
                    Add Custom Quest
                  </>
                )}
              </button>
            </div>

            {showAddGoal && (
              <form onSubmit={handleAddGoal} className="glass-card quest-add-form fade-in">
                <h4 className="quest-form-title">Create Custom Self-Regulation Quest</h4>
                <div className="quest-form-grid">
                  <div className="form-group flex-grow">
                    <label className="form-label">Quest Title / Target Habit</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Read official docs, 30m outdoor walk, solve bug without AI"
                      value={newGoalTitle}
                      onChange={e => setNewGoalTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group width-120">
                    <label className="form-label">Daily Target</label>
                    <input 
                      type="number" 
                      step="0.5" 
                      min="0.5" 
                      max="24.0"
                      value={newGoalTarget}
                      onChange={e => setNewGoalTarget(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="quest-form-actions">
                  <button type="submit" className="btn btn-primary btn-save-quest">
                    Activate Quest
                  </button>
                </div>
              </form>
            )}

            {loadingGoals ? (
              <div className="quest-loading">
                Loading daily active quests...
              </div>
            ) : goals.length === 0 ? (
              <div className="quest-empty-state">
                No active quests for today. Add a custom quest above to start logging your progress!
              </div>
            ) : (
              <div className="quest-cards-list">
                {goals.map(goal => {
                  const percent = Math.min(100, Math.round((goal.current_val / goal.target_val) * 100));
                  const isUnitHour = goal.title.toLowerCase().includes('sleep') || goal.title.toLowerCase().includes('study') || goal.title.toLowerCase().includes('time');
                  return (
                    <div 
                      key={goal.id} 
                      className={`glass-card quest-item-card ${goal.completed ? 'completed' : ''}`}
                    >
                      <div className="quest-item-main">
                        <div className="quest-item-left">
                          <div 
                            className={`quest-item-checkbox ${goal.completed ? 'checked' : ''}`}
                            onClick={() => handleUpdateGoal(goal.id, { completed: !goal.completed, current_val: !goal.completed ? goal.target_val : 0.0 })}
                          >
                            {goal.completed && <Check size={14} />}
                          </div>
                          <div className="quest-item-details">
                            <span className="quest-item-title">{goal.title}</span>
                            <span className="quest-item-target">
                              Target: {goal.target_val} {isUnitHour ? 'hours' : 'units'} per day
                            </span>
                          </div>
                        </div>
                        <button 
                          type="button"
                          className="quest-item-delete"
                          onClick={() => handleDeleteGoal(goal.id)}
                          title="Remove Quest"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      {/* Slider Control */}
                      <div className="quest-item-progress">
                        <span className="quest-progress-numbers">
                          {goal.current_val.toFixed(1)} / {goal.target_val.toFixed(1)}
                        </span>
                        <input 
                          type="range"
                          min="0.0"
                          max={goal.target_val * 1.5}
                          step="0.5"
                          value={goal.current_val}
                          onChange={e => handleUpdateGoal(goal.id, { current_val: parseFloat(e.target.value) })}
                          className="range-slider quest-slider"
                        />
                        <span className="quest-progress-percentage">{percent}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="glass-card quest-panel">
            <div className="quest-panel-header">
              <div>
                <h3 className="quest-panel-title">{currentPhase.subtitle}</h3>
                <p className="quest-panel-desc">Follow these targeted missions to restore neuroplasticity and build independent capacity.</p>
              </div>
              
              <div className="quest-panel-progress-info">
                <span className="quest-panel-progress-txt">{progress}% Completed</span>
                <div className="quest-progress-bar-container">
                  <div className="quest-progress-bar-fill" style={{ width: `${progress}%` }}></div>
                </div>
              </div>
            </div>

            <div className="quest-cards-list">
              {currentPhase.tasks.map(task => {
                const isChecked = !!checkedTasks[task.id];
                return (
                  <div 
                    key={task.id} 
                    className={`glass-card quest-task-card ${isChecked ? 'completed' : ''}`}
                    onClick={() => toggleTask(task.id)}
                  >
                    <div className="quest-task-checkbox-wrapper">
                      <div className={`quest-item-checkbox ${isChecked ? 'checked' : ''}`}>
                        {isChecked && <Check size={14} />}
                      </div>
                    </div>
                    <div className="quest-task-text">
                      <span className="quest-task-title">{task.title}</span>
                      <span className="quest-task-desc">{task.desc}</span>
                    </div>
                    <div className={`quest-task-badge ${isChecked ? 'completed' : 'active'}`}>
                      {isChecked ? 'Logged' : 'Active'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
