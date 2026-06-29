from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

# User Login Table
class User(db.Model):
    __tablename__ = 'users'
    id         = db.Column(db.Integer, primary_key=True)
    name       = db.Column(db.String(100), nullable=False)
    email      = db.Column(db.String(100), unique=True, nullable=False)
    password   = db.Column(db.String(200), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    results    = db.relationship('Result', backref='user', lazy=True)
    goals      = db.relationship('Goal', backref='user', lazy=True)

# Prediction Results Table
class Result(db.Model):
    __tablename__ = 'results'
    id              = db.Column(db.Integer, primary_key=True)
    student_ref_id  = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    
    # Contact and Activity Log Info
    name            = db.Column(db.String(100), nullable=True)
    email           = db.Column(db.String(100), nullable=True)
    phone           = db.Column(db.String(50), nullable=True)
    activity        = db.Column(db.String(255), nullable=True)
    timestamp       = db.Column(db.String(100), nullable=True)
    
    # Detailed Features (for ML predictions and full compatibility)
    Student_ID      = db.Column(db.String(50), nullable=True)
    Age             = db.Column(db.Integer, nullable=True)
    Gender          = db.Column(db.String(50), nullable=True)
    Field_of_Study  = db.Column(db.String(100), nullable=True)
    Study_Hours_Per_Day = db.Column(db.Float, nullable=True)
    AI_Usage_Hours_Per_Day = db.Column(db.Float, nullable=True)
    AI_Purpose      = db.Column(db.String(100), nullable=True)
    AI_Dependency_Score = db.Column(db.Integer, nullable=True)
    Task_Complexity_Delegated = db.Column(db.Integer, nullable=True)
    Self_Reported_Learning_Rate = db.Column(db.Integer, nullable=True)
    Cognitive_Effort_Score = db.Column(db.Integer, nullable=True)
    Burnout_Symptom_Frequency = db.Column(db.String(100), nullable=True)
    Sleep_Hours_Per_Night = db.Column(db.Integer, nullable=True)
    Academic_Performance_GPA = db.Column(db.Float, nullable=True)
    
    # Prediction Results
    dependency_type = db.Column(db.String(50), nullable=True)
    burnout_risk    = db.Column(db.String(50), nullable=True)
    career_risk     = db.Column(db.Float, nullable=True)
    
    # Fields from user-provided schema
    daily_ai_hrs    = db.Column(db.Float, nullable=True)
    stress_level    = db.Column(db.Integer, nullable=True)
    sleep_hrs       = db.Column(db.Float, nullable=True)
    
    # Counselor Intervention Tracker
    intervention_notes = db.Column(db.Text, nullable=True)
    status             = db.Column(db.String(50), default="No Action")
    
    created_at      = db.Column(db.DateTime, default=datetime.utcnow)

# Daily Self-Regulation and Wellness Goals Tracker
class Goal(db.Model):
    __tablename__ = 'goals'
    id          = db.Column(db.Integer, primary_key=True)
    student_id  = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    title       = db.Column(db.String(255), nullable=False)
    target_val  = db.Column(db.Float, nullable=False)
    current_val = db.Column(db.Float, default=0.0)
    completed   = db.Column(db.Boolean, default=False)
    date        = db.Column(db.String(50), nullable=False)
    created_at  = db.Column(db.DateTime, default=datetime.utcnow)

