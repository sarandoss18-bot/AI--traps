import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, Brain, Cpu, BookOpen } from 'lucide-react';

const FIELDS = ['Computer Science', 'Engineering', 'Business', 'Sciences', 'Arts', 'Medical', 'Other'];
const PURPOSES = ['Code Generation', 'Essay Writing', 'Research', 'Solving Homework', 'Exam Prep', 'None', 'Other'];
const GENDERS = ['Male', 'Female', 'Non-binary'];
const BURNOUT_FREQS = ['Never', 'Rarely', 'Sometimes', 'Frequently', 'Always'];

export default function PredictorForm({ onSubmit, initialData }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(initialData || {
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
    Academic_Performance_GPA: 3.2
  });

  const updateField = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const getDependencyStyle = (score) => {
    if (score >= 70) return { background: 'var(--accent-rose)', color: 'white' };
    if (score >= 40) return { background: 'var(--accent-yellow)', color: 'black' };
    return { background: 'var(--accent-green)', color: 'black' };
  };

  const getComplexityStyle = (score) => {
    if (score >= 60) return { background: 'var(--accent-rose)', color: 'white' };
    if (score >= 35) return { background: 'var(--accent-yellow)', color: 'black' };
    return { background: 'var(--accent-green)', color: 'black' };
  };

  const getLearningStyle = (score) => {
    if (score >= 7) return { background: 'var(--accent-green)', color: 'black' };
    if (score >= 5) return { background: 'var(--accent-yellow)', color: 'black' };
    return { background: 'var(--accent-rose)', color: 'white' };
  };

  const getEffortStyle = (score) => {
    if (score >= 7) return { background: 'var(--accent-green)', color: 'black' };
    if (score >= 5) return { background: 'var(--accent-yellow)', color: 'black' };
    return { background: 'var(--accent-rose)', color: 'white' };
  };

  // Auto-calculate cognitive metrics based on Step 1 and 2 inputs in the background
  useEffect(() => {
    const studyHours = parseFloat(formData.Study_Hours_Per_Day) || 0;
    const aiHours = parseFloat(formData.AI_Usage_Hours_Per_Day) || 0;
    const purpose = formData.AI_Purpose || 'None';
    
    // Normalize GPA to 4.0 scale for calculation
    let gpa = parseFloat(formData.Academic_Performance_GPA) || 3.0;
    const gpaScale = parseFloat(formData.GPA_Scale) || 4;
    if (gpaScale === 10) {
      gpa = (gpa / 10.0) * 4.0;
    }

    // 1. AI Dependency Score
    let aiDependency = 0;
    if (purpose !== 'None' && aiHours > 0 && (studyHours + aiHours) > 0) {
      const ratio = aiHours / (studyHours + aiHours);
      let depBase = ratio * 100;
      if (purpose === 'Code Generation') depBase += 10;
      else if (purpose === 'Solving Homework') depBase += 15;
      else if (purpose === 'Essay Writing') depBase += 10;
      else if (purpose === 'Research') depBase -= 10;
      else if (purpose === 'Exam Prep') depBase -= 5;
      aiDependency = Math.min(100, Math.max(0, Math.round(depBase)));
    }

    // 2. Task Complexity Delegated
    let complexity = 0;
    if (purpose !== 'None' && aiHours > 0) {
      let compBase = 50;
      if (purpose === 'Solving Homework') compBase = 75;
      else if (purpose === 'Code Generation') compBase = 70;
      else if (purpose === 'Essay Writing') compBase = 65;
      else if (purpose === 'Research') compBase = 40;
      else if (purpose === 'Exam Prep') compBase = 30;
      
      if (aiHours > 5) compBase += 15;
      else if (aiHours < 1) compBase -= 15;
      complexity = Math.min(100, Math.max(0, Math.round(compBase)));
    }

    // 3. Self-Reported Learning Rate
    let learningRate = 7;
    const gpaRatio = gpa / 4.0;
    if (gpaRatio > 0.85) learningRate += 2;
    else if (gpaRatio > 0.75) learningRate += 1;
    else if (gpaRatio < 0.65) learningRate -= 2;
    
    if (studyHours > 6.0 && gpaRatio < 0.7) {
      learningRate -= 2; // Struggling despite high study
    }
    learningRate = Math.min(10, Math.max(1, learningRate));

    // 4. Cognitive Effort Score
    let cognitiveEffort = 7;
    if (aiHours > 4.0) {
      cognitiveEffort -= Math.round((aiHours - 4.0) * 1.0);
    }
    if (studyHours > aiHours) {
      cognitiveEffort += 1;
    }
    if (purpose === 'Research' || purpose === 'Exam Prep') {
      cognitiveEffort += 1;
    } else if (purpose === 'Solving Homework' || purpose === 'Essay Writing') {
      cognitiveEffort -= 1;
    }
    cognitiveEffort = Math.min(10, Math.max(1, cognitiveEffort));

    // Update state if values changed to avoid infinite render loops
    if (
      formData.AI_Dependency_Score !== aiDependency ||
      formData.Task_Complexity_Delegated !== complexity ||
      formData.Self_Reported_Learning_Rate !== learningRate ||
      formData.Cognitive_Effort_Score !== cognitiveEffort
    ) {
      setFormData(prev => ({
        ...prev,
        AI_Dependency_Score: aiDependency,
        Task_Complexity_Delegated: complexity,
        Self_Reported_Learning_Rate: learningRate,
        Cognitive_Effort_Score: cognitiveEffort
      }));
    }
  }, [
    formData.Study_Hours_Per_Day,
    formData.AI_Usage_Hours_Per_Day,
    formData.AI_Purpose,
    formData.Academic_Performance_GPA,
    formData.GPA_Scale
  ]);

  const handleNext = () => {
    if (step < 3) setStep(prev => prev + 1);
  };

  const handlePrev = () => {
    if (step > 1) setStep(prev => prev - 1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="glass-card form-card fade-in">
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '8px' }}>Student Assessment Form</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Input study habits & AI dependency parameters to calculate risks</p>
      </div>

      {/* Progress Tracker */}
      <div className="form-steps">
        <div className={`step-indicator ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>1</div>
        <div className={`step-indicator ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>2</div>
        <div className={`step-indicator ${step >= 3 ? 'active' : ''}`}>3</div>
      </div>

      <form onSubmit={handleSubmit}>
        
        {/* Step 1: Academic & Demographics */}
        {step === 1 && (
          <div className="fade-in">
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '20px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BookOpen size={18} className="badge-purple" style={{ border: 'none', background: 'none' }} /> Step 1: Academic & Demographics
            </h3>
            
            <div className="form-group-grid">
              <div className="form-group">
                <label className="form-label">
                  Age <span className="form-label-badge">{formData.Age} Years</span>
                </label>
                <div className="slider-container">
                  <input 
                    type="range" min="18" max="30" 
                    value={formData.Age} 
                    className="range-slider" 
                    onChange={e => updateField('Age', parseInt(e.target.value))} 
                  />
                  <div className="slider-labels">
                    <span>18</span>
                    <span>30</span>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Gender</label>
                <div className="selector-grid">
                  {GENDERS.map(g => (
                    <div 
                      key={g} 
                      className={`selector-option ${formData.Gender === g ? 'selected' : ''}`}
                      onClick={() => updateField('Gender', g)}
                    >
                      {g}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="form-group-grid">
              <div className="form-group">
                <label className="form-label">Field of Study</label>
                <select 
                  value={FIELDS.includes(formData.Field_of_Study) ? formData.Field_of_Study : 'Other'} 
                  onChange={e => {
                    const val = e.target.value;
                    updateField('Field_of_Study', val);
                  }}
                >
                  {FIELDS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
                {(!FIELDS.filter(f => f !== 'Other').includes(formData.Field_of_Study) || formData.Field_of_Study === 'Other') && (
                  <input
                    type="text"
                    placeholder="Enter custom field of study..."
                    value={formData.Field_of_Study === 'Other' ? '' : formData.Field_of_Study}
                    onChange={e => updateField('Field_of_Study', e.target.value || 'Other')}
                    style={{ marginTop: '10px' }}
                  />
                )}
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label className="form-label" style={{ margin: 0 }}>
                    Academic Performance (GPA) <span className="form-label-badge">{formData.Academic_Performance_GPA.toFixed(2)} / {(formData.GPA_Scale || 4)}.0</span>
                  </label>
                  <div style={{ display: 'flex', gap: '2px', background: 'rgba(255,255,255,0.05)', padding: '2px', borderRadius: '6px', border: '1px solid var(--border-glass)' }}>
                    <button
                      type="button"
                      onClick={() => {
                        updateField('GPA_Scale', 4);
                        if (formData.Academic_Performance_GPA > 4.0) {
                          updateField('Academic_Performance_GPA', parseFloat((formData.Academic_Performance_GPA * 0.4).toFixed(2)));
                        }
                      }}
                      className="btn"
                      style={{
                        padding: '3px 8px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        borderRadius: '4px',
                        background: (formData.GPA_Scale || 4) === 4 ? 'var(--primary)' : 'transparent',
                        color: 'white',
                        border: 'none'
                      }}
                    >
                      4.0
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateField('GPA_Scale', 10);
                        if (formData.Academic_Performance_GPA <= 4.0) {
                          updateField('Academic_Performance_GPA', parseFloat((formData.Academic_Performance_GPA * 2.5).toFixed(2)));
                        }
                      }}
                      className="btn"
                      style={{
                        padding: '3px 8px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        borderRadius: '4px',
                        background: (formData.GPA_Scale || 4) === 10 ? 'var(--primary)' : 'transparent',
                        color: 'white',
                        border: 'none'
                      }}
                    >
                      10.0
                    </button>
                  </div>
                </div>
                <div className="slider-container">
                  <input 
                    type="range" min="0.0" max={(formData.GPA_Scale || 4) === 10 ? "10.0" : "4.0"} step={(formData.GPA_Scale || 4) === 10 ? "0.1" : "0.05"}
                    value={formData.Academic_Performance_GPA} 
                    className="range-slider" 
                    onChange={e => updateField('Academic_Performance_GPA', parseFloat(e.target.value))} 
                  />
                  <div className="slider-labels">
                    <span>0.0 (F)</span>
                    <span>{(formData.GPA_Scale || 4)}.0 (A+)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Study & AI Habits */}
        {step === 2 && (
          <div className="fade-in">
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '20px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Cpu size={18} className="badge-cyan" style={{ border: 'none', background: 'none' }} /> Step 2: Time Management & AI Focus
            </h3>
            
            <div className="form-group-grid">
              <div className="form-group">
                <label className="form-label">
                  Non-AI Study Hours / Day <span className="form-label-badge">{formData.Study_Hours_Per_Day.toFixed(1)} Hrs</span>
                </label>
                <div className="slider-container">
                  <input 
                    type="range" min="0.0" max="15.0" step="0.5"
                    value={formData.Study_Hours_Per_Day} 
                    className="range-slider" 
                    onChange={e => updateField('Study_Hours_Per_Day', parseFloat(e.target.value))} 
                  />
                  <div className="slider-labels">
                    <span>0 hrs (No Study)</span>
                    <span>15 hrs (Intense)</span>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  AI Tool Interaction / Day <span className="form-label-badge">{formData.AI_Usage_Hours_Per_Day.toFixed(1)} Hrs</span>
                </label>
                <div className="slider-container">
                  <input 
                    type="range" min="0.0" max="15.0" step="0.5"
                    value={formData.AI_Usage_Hours_Per_Day} 
                    className="range-slider" 
                    onChange={e => {
                      const val = parseFloat(e.target.value);
                      updateField('AI_Usage_Hours_Per_Day', val);
                      if (val > 0 && formData.AI_Purpose === 'None') {
                        updateField('AI_Purpose', 'Research');
                      }
                    }} 
                  />
                  <div className="slider-labels">
                    <span>0 hrs (No AI)</span>
                    <span>15 hrs (AI Dependent)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="form-group-grid">
              <div className="form-group">
                <label className="form-label">Primary AI Purpose</label>
                <select 
                  value={PURPOSES.includes(formData.AI_Purpose) ? formData.AI_Purpose : 'Other'} 
                  onChange={e => {
                    const val = e.target.value;
                    const prevVal = formData.AI_Purpose;
                    updateField('AI_Purpose', val);
                    if (val === 'None') {
                      updateField('AI_Dependency_Score', 0);
                      updateField('Task_Complexity_Delegated', 0);
                      updateField('AI_Usage_Hours_Per_Day', 0);
                    } else if (prevVal === 'None' && formData.AI_Usage_Hours_Per_Day === 0) {
                      updateField('AI_Usage_Hours_Per_Day', 2.0);
                    }
                  }}
                >
                  {PURPOSES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                {(!PURPOSES.filter(p => p !== 'Other').includes(formData.AI_Purpose) || formData.AI_Purpose === 'Other') && (
                  <input
                    type="text"
                    placeholder="Enter custom AI purpose..."
                    value={formData.AI_Purpose === 'Other' ? '' : formData.AI_Purpose}
                    onChange={e => updateField('AI_Purpose', e.target.value || 'Other')}
                    style={{ marginTop: '10px' }}
                  />
                )}
              </div>

              <div className="form-group">
                <label className="form-label">
                  Sleep Duration / Night (Hours)
                </label>
                <input 
                  type="number" 
                  min="1" 
                  max="24" 
                  value={formData.Sleep_Hours_Per_Night} 
                  placeholder="e.g. 7"
                  onChange={e => {
                    const val = parseInt(e.target.value);
                    updateField('Sleep_Hours_Per_Night', isNaN(val) ? '' : Math.min(24, Math.max(0, val)));
                  }} 
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Cognitive & Dependency Indicators (Auto-calculated) */}
        {step === 3 && (
          <div className="fade-in">
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '20px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Brain size={18} className="badge-rose" style={{ border: 'none', background: 'none' }} /> Step 3: Cognitive Friction & Stress Indicators
            </h3>
            
            <div className="form-group-grid">
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  AI Dependency Score 
                  <span className="form-label-badge" style={getDependencyStyle(formData.AI_Dependency_Score)}>
                    {formData.AI_Dependency_Score}% (Calculated)
                  </span>
                </label>
                <div className="slider-container">
                  <div style={{
                    width: '100%',
                    height: '8px',
                    background: 'rgba(255,255,255,0.06)',
                    borderRadius: '4px',
                    overflow: 'hidden',
                    position: 'relative',
                    marginTop: '10px',
                    marginBottom: '10px'
                  }}>
                    <div style={{
                      width: `${formData.AI_Dependency_Score}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, var(--accent-purple), var(--accent-rose))',
                      borderRadius: '4px',
                      transition: 'width 0.4s ease-out'
                    }}></div>
                  </div>
                  <div className="slider-labels">
                    <span>0% (Autonomous)</span>
                    <span>100% (Dependent)</span>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  Task Complexity Outsourced 
                  <span className="form-label-badge" style={getComplexityStyle(formData.Task_Complexity_Delegated)}>
                    {formData.Task_Complexity_Delegated}% (Calculated)
                  </span>
                </label>
                <div className="slider-container">
                  <div style={{
                    width: '100%',
                    height: '8px',
                    background: 'rgba(255,255,255,0.06)',
                    borderRadius: '4px',
                    overflow: 'hidden',
                    position: 'relative',
                    marginTop: '10px',
                    marginBottom: '10px'
                  }}>
                    <div style={{
                      width: `${formData.Task_Complexity_Delegated}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, var(--accent-cyan), var(--accent-blue))',
                      borderRadius: '4px',
                      transition: 'width 0.4s ease-out'
                    }}></div>
                  </div>
                  <div className="slider-labels">
                    <span>0% (Just Grammar)</span>
                    <span>100% (No Critical Thinking)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="form-group-grid" style={{ marginBottom: '24px' }}>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  Self-Reported Learning Rate 
                  <span className="form-label-badge" style={getLearningStyle(formData.Self_Reported_Learning_Rate)}>
                    {formData.Self_Reported_Learning_Rate} / 10 (Calculated)
                  </span>
                </label>
                <div className="slider-container">
                  <div style={{
                    width: '100%',
                    height: '8px',
                    background: 'rgba(255,255,255,0.06)',
                    borderRadius: '4px',
                    overflow: 'hidden',
                    position: 'relative',
                    marginTop: '10px',
                    marginBottom: '10px'
                  }}>
                    <div style={{
                      width: `${formData.Self_Reported_Learning_Rate * 10}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, var(--accent-green), var(--primary))',
                      borderRadius: '4px',
                      transition: 'width 0.4s ease-out'
                    }}></div>
                  </div>
                  <div className="slider-labels">
                    <span>1 (Struggling)</span>
                    <span>10 (Excellent Retention)</span>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  Cognitive Effort Score 
                  <span className="form-label-badge" style={getEffortStyle(formData.Cognitive_Effort_Score)}>
                    {formData.Cognitive_Effort_Score} / 10 (Calculated)
                  </span>
                </label>
                <div className="slider-container">
                  <div style={{
                    width: '100%',
                    height: '8px',
                    background: 'rgba(255,255,255,0.06)',
                    borderRadius: '4px',
                    overflow: 'hidden',
                    position: 'relative',
                    marginTop: '10px',
                    marginBottom: '10px'
                  }}>
                    <div style={{
                      width: `${formData.Cognitive_Effort_Score * 10}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, var(--accent-yellow), var(--accent-sunset, #ea580c))',
                      borderRadius: '4px',
                      transition: 'width 0.4s ease-out'
                    }}></div>
                  </div>
                  <div className="slider-labels">
                    <span>1 (Under-thinking)</span>
                    <span>10 (Max Active Recall)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">How often do you feel burned out, empty or exhausted?</label>
              <div className="selector-grid">
                {BURNOUT_FREQS.map(bf => (
                  <div 
                    key={bf} 
                    className={`selector-option ${formData.Burnout_Symptom_Frequency === bf ? 'selected' : ''}`}
                    onClick={() => updateField('Burnout_Symptom_Frequency', bf)}
                  >
                    {bf}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px', borderTop: '1px solid var(--border-glass)', paddingTop: '20px' }}>
          {step > 1 ? (
            <button key="btn-prev" type="button" className="btn btn-secondary" onClick={handlePrev}>
              <ChevronLeft size={16} /> Back
            </button>
          ) : (
            <div key="prev-placeholder" />
          )}

          {step < 3 ? (
            <button key="btn-next" type="button" className="btn btn-primary" onClick={handleNext}>
              Continue <ChevronRight size={16} />
            </button>
          ) : (
            <button key="btn-submit" type="submit" className="btn btn-primary" style={{ background: 'var(--accent-cyan)', boxShadow: '0 4px 14px rgba(6, 182, 212, 0.3)' }}>
              Calculate Diagnostics <Brain size={16} />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
