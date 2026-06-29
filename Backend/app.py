import os
import pandas as pd
import numpy as np
from datetime import datetime
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv

import urllib.parse

# Load models and encoders
from predict import predict_all, DATASET_PATH, get_val_with_default
# Alerts functions
from email_alert import send_email_alert
from alerts import generate_pdf_report, cleanup_old_reports
# Database instance and models
from database import db, User, Result, Goal

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

def sanitize_email(email_str):
    if not email_str:
        return email_str
    email_str = email_str.strip()
    if email_str.lower().endswith("@gamil.com"):
        email_str = email_str[:-10] + "@gmail.com"
    return email_str

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# SQL Server Configuration via pyodbc Windows Authentication
server = "LAPTOP-LQHRGID7"
database = "AI_Traps"
driver = "ODBC Driver 17 for SQL Server"
conn_str = f"DRIVER={{{driver}}};SERVER={server};DATABASE={database};Trusted_Connection=yes;"
params = urllib.parse.quote_plus(conn_str)

app.config['SQLALCHEMY_DATABASE_URI'] = f"mssql+pyodbc:///?odbc_connect={params}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = 'aitrap2024'

db.init_app(app)

def check_and_upgrade_db():
    try:
        from sqlalchemy import inspect, text
        inspector = inspect(db.engine)
        if 'results' in inspector.get_table_names():
            columns = [c['name'] for c in inspector.get_columns('results')]
            with db.engine.begin() as conn:
                if 'intervention_notes' not in columns:
                    if 'mssql' in db.engine.name:
                        conn.execute(text("ALTER TABLE results ADD intervention_notes NVARCHAR(MAX) NULL"))
                    else:
                        conn.execute(text("ALTER TABLE results ADD COLUMN intervention_notes TEXT NULL"))
                if 'status' not in columns:
                    if 'mssql' in db.engine.name:
                        conn.execute(text("ALTER TABLE results ADD status NVARCHAR(50) DEFAULT 'No Action' NULL"))
                    else:
                        conn.execute(text("ALTER TABLE results ADD COLUMN status VARCHAR(50) DEFAULT 'No Action' NULL"))
        print("[INFO] Database schema check/upgrade completed successfully.")
    except Exception as e:
        print(f"[WARNING] Database upgrade check failed: {e}")

with app.app_context():
    db.create_all()
    check_and_upgrade_db()
    
    # Seed demo users if not present
    demo_users = [
        {"name": "Demo Student", "email": "student@example.com", "password": "password123"},
        {"name": "Ramesh Kumar", "email": "ramesh@university.edu", "password": "password123"}
    ]
    for du in demo_users:
        existing = User.query.filter_by(email=du["email"]).first()
        if not existing:
            hashed = generate_password_hash(du["password"])
            u = User(name=du["name"], email=du["email"], password=hashed)
            db.session.add(u)
    db.session.commit()
    print("[INFO] SQL Server Database Ready!")

# ── ROOT HOME ─────────────────────
@app.route("/", methods=["GET"])
def home():
    return jsonify({"message": "AI-Trap API is running on SQL Server.", "status": "active"})

# ── REGISTER ──────────────────────
@app.route('/register', methods=['POST'])
def register():
    try:
        data = request.json
        if not data or 'email' not in data or 'password' not in data or 'name' not in data:
            return jsonify({
                'success': False,
                'message': 'Name, email, and password are required!'
            }), 400

        email = sanitize_email(data['email'])
        existing = User.query.filter_by(email=email).first()
        if existing:
            return jsonify({
                'success': False,
                'message': 'Email already registered!'
            }), 400

        hashed = generate_password_hash(data['password'])
        user_obj = User(
            name     = data['name'],
            email    = email,
            password = hashed
        )
        db.session.add(user_obj)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Registration successful!',
            'student_id': user_obj.id,
            'name': user_obj.name
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# ── LOGIN ─────────────────────────
@app.route('/login', methods=['POST'])
def login():
    try:
        data = request.json
        if not data or 'email' not in data or 'password' not in data:
            return jsonify({
                'success': False,
                'message': 'Email and password are required!'
            }), 400

        email = sanitize_email(data['email'])
        user_obj = User.query.filter_by(email=email).first()
        if not user_obj or not check_password_hash(user_obj.password, data['password']):
            return jsonify({
                'success': False,
                'message': 'Invalid email or password!'
            }), 401

        return jsonify({
            'success':    True,
            'student_id': user_obj.id,
            'name':       user_obj.name,
            'email':      user_obj.email
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# ── PREDICT & SAVE ────────────────
@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        if not data:
            return jsonify({"success": False, "message": "No data provided"}), 400

        # Predict ML Outcomes
        result = predict_all(data)
        
        # Resolve User Reference
        student_id = data.get('student_id')
        user_obj = None
        if student_id:
            user_obj = User.query.get(student_id)

        # Save to SQL Server DB
        new_result = Result(
            student_ref_id          = student_id,
            name                    = data.get('name') or (user_obj.name if user_obj else 'Anonymous'),
            email                   = sanitize_email(data.get('email') or (user_obj.email if user_obj else 'anonymous@example.com')),
            phone                   = data.get('phone', ''),
            activity                = 'Diagnostic Assessment',
            timestamp               = datetime.now().strftime("%m/%d/%Y, %I:%M:%S %p"),
            
            # Form Inputs
            Student_ID              = data.get('Student_ID') or str(student_id) or '',
            Age                     = get_val_with_default(data, ['Age', 'age'], 20),
            Gender                  = get_val_with_default(data, ['Gender', 'gender'], 'Male'),
            Field_of_Study          = get_val_with_default(data, ['Field_of_Study', 'field_of_study'], 'Computer Science'),
            Study_Hours_Per_Day     = get_val_with_default(data, ['Study_Hours_Per_Day', 'study_hours_per_day', 'study_hours'], 4.0),
            AI_Usage_Hours_Per_Day  = get_val_with_default(data, ['AI_Usage_Hours_Per_Day', 'ai_usage_hours_per_day', 'daily_ai_usage_hrs'], 2.0),
            AI_Purpose              = get_val_with_default(data, ['AI_Purpose', 'ai_purpose'], 'Research'),
            AI_Dependency_Score     = get_val_with_default(data, ['AI_Dependency_Score', 'ai_dependency_score', 'stress_level'], 40),
            Task_Complexity_Delegated = get_val_with_default(data, ['Task_Complexity_Delegated', 'task_complexity_delegated'], 30),
            Self_Reported_Learning_Rate = get_val_with_default(data, ['Self_Reported_Learning_Rate', 'self_reported_learning_rate'], 7),
            Cognitive_Effort_Score  = get_val_with_default(data, ['Cognitive_Effort_Score', 'cognitive_effort_score'], 7),
            Burnout_Symptom_Frequency = get_val_with_default(data, ['Burnout_Symptom_Frequency', 'burnout_symptom_frequency'], 'Sometimes'),
            Sleep_Hours_Per_Night   = get_val_with_default(data, ['Sleep_Hours_Per_Night', 'sleep_hours_per_night', 'sleep_hrs'], 7),
            Academic_Performance_GPA = get_val_with_default(data, ['Academic_Performance_GPA', 'academic_performance_gpa'], 3.2),
            
            # Predictions
            dependency_type         = result['dependency_type'],
            burnout_risk            = result['burnout_risk'],
            career_risk             = result['career_risk'],
            
            # Legacy properties
            daily_ai_hrs            = get_val_with_default(data, ['daily_ai_usage_hrs', 'AI_Usage_Hours_Per_Day'], 2.0),
            stress_level            = get_val_with_default(data, ['stress_level', 'AI_Dependency_Score'], 40),
            sleep_hrs               = get_val_with_default(data, ['sleep_hrs', 'Sleep_Hours_Per_Night'], 7.0)
        )
        db.session.add(new_result)
        db.session.commit()

        # Send Alerts in Try Blocks (prevent SMTP/Twilio failures from blocking results)
        student_name = data.get('name') or (user_obj.name if user_obj else 'Student')
        student_email = sanitize_email(data.get('email') or (user_obj.email if user_obj else ''))
        student_phone = data.get('phone') or '9999999999'

        if student_email:
            try:
                # Generate temporary PDF to attach
                temp_pdf = f"report_temp_{student_name.replace(' ', '_')}.pdf"
                # Inputs dict for PDF template
                pdf_inputs = {
                    'Name': student_name,
                    'Age': new_result.Age, 'Gender': new_result.Gender, 'Field_of_Study': new_result.Field_of_Study,
                    'Study_Hours_Per_Day': new_result.Study_Hours_Per_Day, 'Sleep_Hours_Per_Night': new_result.Sleep_Hours_Per_Night,
                    'AI_Usage_Hours_Per_Day': new_result.AI_Usage_Hours_Per_Day, 'AI_Purpose': new_result.AI_Purpose,
                    'Academic_Performance_GPA': new_result.Academic_Performance_GPA,
                    'GPA_Scale': data.get('GPA_Scale') or (10 if new_result.Academic_Performance_GPA > 4.0 else 4),
                    'AI_Dependency_Score': new_result.AI_Dependency_Score, 'Task_Complexity_Delegated': new_result.Task_Complexity_Delegated,
                    'Self_Reported_Learning_Rate': new_result.Self_Reported_Learning_Rate, 'Cognitive_Effort_Score': new_result.Cognitive_Effort_Score,
                    'Burnout_Symptom_Frequency': new_result.Burnout_Symptom_Frequency
                }
                pdf_preds = {
                    'AI_Usage_Type': result['dependency_type'],
                    'Burnout_Risk_Level': result['burnout_risk'],
                    'Career_Risk_Level': str(result['career_risk'])
                }
                generate_pdf_report(pdf_inputs, pdf_preds, temp_pdf)
                
                # Send email
                send_email_alert(
                    student_name,
                    student_email,
                    result['dependency_type'],
                    result['burnout_risk'],
                    result['career_risk'],
                    pdf_path=temp_pdf,
                    dependency_score=new_result.AI_Dependency_Score,
                    study_hours=new_result.Study_Hours_Per_Day,
                    ai_hours=new_result.AI_Usage_Hours_Per_Day,
                    sleep_hours=new_result.Sleep_Hours_Per_Night
                )
                
                # Delete temp file
                if os.path.exists(temp_pdf):
                    os.remove(temp_pdf)
            except Exception as e:
                print(f"[ERROR] Auto Email Error: {e}")



        # Calculate risk reasons/factors matching the original Flask logic
        reasons = []
        if new_result.AI_Dependency_Score > 70:
            reasons.append("High overall dependency on AI engines reduces independent retention.")
        if new_result.Task_Complexity_Delegated > 60:
            reasons.append("Outsourcing complex problem solving restricts synaptic pathway development for critical thinking.")
        if new_result.Cognitive_Effort_Score < 4:
            reasons.append("Under-thinking: Low cognitive engagement during learning leads to weak conceptual neural mapping.")
        if new_result.Sleep_Hours_Per_Night < 6:
            reasons.append("Inadequate sleep impairs memory consolidation and accelerates physical burnout.")
        if new_result.Study_Hours_Per_Day < 2.0 and result['dependency_type'] == 'Dependent':
            reasons.append("High AI usage paired with low self-study limits core understanding.")
            
        if not reasons:
            reasons.append("Optimal balance of study hours, cognitive stimulation, and sleep.")

        return jsonify({
            'success':          True,
            'dependency_type':  result['dependency_type'],
            'burnout_risk':     result['burnout_risk'],
            'career_risk':      result['career_risk'],
            'Risk_Factors':     reasons,
            'id':               new_result.id
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# ── LEGACY API PREDICT (GETS MAPPED FOR COMPATIBILITY) ──
@app.route("/api/predict", methods=["POST"])
def api_predict():
    try:
        data = request.json
        if not data:
            return jsonify({"error": "No input data provided"}), 400

        result = predict_all(data)
        
        # Calculate risk reasons/factors matching the original Flask logic
        reasons = []
        if data.get('AI_Dependency_Score', 0) > 70:
            reasons.append("High overall dependency on AI engines reduces independent retention.")
        if data.get('Task_Complexity_Delegated', 0) > 60:
            reasons.append("Outsourcing complex problem solving restricts synaptic pathway development for critical thinking.")
        if data.get('Cognitive_Effort_Score', 0) < 4:
            reasons.append("Under-thinking: Low cognitive engagement during learning leads to weak conceptual neural mapping.")
        if data.get('Sleep_Hours_Per_Night', 0) < 6:
            reasons.append("Inadequate sleep impairs memory consolidation and accelerates physical burnout.")
        if (data.get('Study_Hours_Per_Day', 0.0) or data.get('Study_Hours', 0)) < 2.0 and result['dependency_type'] == 'Dependent':
            reasons.append("High AI usage paired with low self-study limits core understanding.")
            
        if not reasons:
            reasons.append("Optimal balance of study hours, cognitive stimulation, and sleep.")

        return jsonify({
            "AI_Usage_Type": result['dependency_type'],
            "Burnout_Risk_Level": result['burnout_risk'],
            "Career_Risk_Level": str(result['career_risk']),
            "Risk_Factors": reasons
        })
    except Exception as e:
        return jsonify({"error": f"Prediction error: {str(e)}"}), 400

# ── HISTORY ───────────────────────
@app.route('/history/<int:student_id>', methods=['GET'])
def history(student_id):
    try:
        results = Result.query.filter_by(student_ref_id=student_id).order_by(Result.created_at.desc()).all()
        data = []
        for r in results:
            # Reconstruct Risk_Factors reasons based on inputs
            reasons = []
            if (r.AI_Dependency_Score or 0) > 70:
                reasons.append("High overall dependency on AI engines reduces independent retention.")
            if (r.Task_Complexity_Delegated or 0) > 60:
                reasons.append("Outsourcing complex problem solving restricts synaptic pathway development for critical thinking.")
            if (r.Cognitive_Effort_Score or 0) < 4:
                reasons.append("Under-thinking: Low cognitive engagement during learning leads to weak conceptual neural mapping.")
            if (r.Sleep_Hours_Per_Night or 0) < 6:
                reasons.append("Inadequate sleep impairs memory consolidation and accelerates physical burnout.")
            if (r.Study_Hours_Per_Day or 0) < 2.0 and r.dependency_type == 'Dependent':
                reasons.append("High AI usage paired with low self-study limits core understanding.")
            if not reasons:
                reasons.append("Optimal balance of study hours, cognitive stimulation, and sleep.")

            # Resolve career risk category representation
            career_risk_level = "Low"
            if r.career_risk is not None:
                if r.career_risk >= 70:
                    career_risk_level = "High"
                elif r.career_risk >= 35:
                    career_risk_level = "Medium"

            data.append({
                'id': r.id,
                'dependency_type': r.dependency_type,
                'burnout_risk':    r.burnout_risk,
                'career_risk':     career_risk_level,
                'date':            r.created_at.strftime('%d-%m-%Y'),
                'inputs': {
                    'Age': r.Age if r.Age is not None else 20,
                    'Gender': r.Gender or 'Male',
                    'Field_of_Study': r.Field_of_Study or 'Computer Science',
                    'Study_Hours_Per_Day': r.Study_Hours_Per_Day if r.Study_Hours_Per_Day is not None else 4.0,
                    'AI_Usage_Hours_Per_Day': r.AI_Usage_Hours_Per_Day if r.AI_Usage_Hours_Per_Day is not None else 2.0,
                    'AI_Purpose': r.AI_Purpose or 'Research',
                    'AI_Dependency_Score': r.AI_Dependency_Score if r.AI_Dependency_Score is not None else 40,
                    'Task_Complexity_Delegated': r.Task_Complexity_Delegated if r.Task_Complexity_Delegated is not None else 30,
                    'Self_Reported_Learning_Rate': r.Self_Reported_Learning_Rate if r.Self_Reported_Learning_Rate is not None else 7,
                    'Cognitive_Effort_Score': r.Cognitive_Effort_Score if r.Cognitive_Effort_Score is not None else 7,
                    'Burnout_Symptom_Frequency': r.Burnout_Symptom_Frequency or 'Sometimes',
                    'Sleep_Hours_Per_Night': r.Sleep_Hours_Per_Night if r.Sleep_Hours_Per_Night is not None else 7,
                    'Academic_Performance_GPA': r.Academic_Performance_GPA if r.Academic_Performance_GPA is not None else 3.2
                },
                'predictions': {
                    'AI_Usage_Type': r.dependency_type,
                    'Burnout_Risk_Level': r.burnout_risk,
                    'Career_Risk_Level': career_risk_level,
                    'Risk_Factors': reasons,
                    'id': r.id,
                    'status': r.status or 'No Action',
                    'intervention_notes': r.intervention_notes or ''
                }
            })

        return jsonify({
            'success': True,
            'history': data
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# ── COUNSELOR SUBMISSIONS (GET) ────
@app.route("/api/submissions", methods=["GET"])
def get_submissions():
    try:
        results = Result.query.order_by(Result.id.desc()).all()
        submissions = []
        for r in results:
            submissions.append({
                'id': r.id,
                'student_id': r.student_ref_id,
                'name': r.name or 'Anonymous',
                'email': r.email or 'anonymous@example.com',
                'phone': r.phone or '',
                'activity': r.activity or 'Diagnostic',
                'timestamp': r.timestamp or r.created_at.strftime("%m/%d/%Y, %I:%M:%S %p"),
                'Student_ID': r.Student_ID or '',
                'Age': r.Age if r.Age is not None else 20,
                'Gender': r.Gender or 'Male',
                'Field_of_Study': r.Field_of_Study or 'Computer Science',
                'Study_Hours_Per_Day': r.Study_Hours_Per_Day if r.Study_Hours_Per_Day is not None else 4.0,
                'AI_Usage_Hours_Per_Day': r.AI_Usage_Hours_Per_Day if r.AI_Usage_Hours_Per_Day is not None else 2.0,
                'AI_Purpose': r.AI_Purpose or 'Research',
                'AI_Dependency_Score': r.AI_Dependency_Score if r.AI_Dependency_Score is not None else 40,
                'Task_Complexity_Delegated': r.Task_Complexity_Delegated if r.Task_Complexity_Delegated is not None else 30,
                'Self_Reported_Learning_Rate': r.Self_Reported_Learning_Rate if r.Self_Reported_Learning_Rate is not None else 7,
                'Cognitive_Effort_Score': r.Cognitive_Effort_Score if r.Cognitive_Effort_Score is not None else 7,
                'Burnout_Symptom_Frequency': r.Burnout_Symptom_Frequency or 'Sometimes',
                'Sleep_Hours_Per_Night': r.Sleep_Hours_Per_Night if r.Sleep_Hours_Per_Night is not None else 7,
                'Academic_Performance_GPA': r.Academic_Performance_GPA if r.Academic_Performance_GPA is not None else 3.2,
                'AI_Usage_Type': r.dependency_type or 'Smart User',
                'Burnout_Risk_Level': r.burnout_risk or 'Medium',
                'Career_Risk_Level': str(r.career_risk) if r.career_risk is not None else "Low",
                'status': r.status or 'No Action',
                'intervention_notes': r.intervention_notes or ''
            })
        return jsonify(submissions)
    except Exception as e:
        return jsonify({"error": f"Database query error: {str(e)}"}), 500

# ── COUNSELOR SUBMISSIONS (POST) ───
@app.route("/api/submissions", methods=["POST"])
def save_submission():
    try:
        data = request.json
        if not data:
            return jsonify({"error": "No data provided"}), 400
        
        name = data.get("name")
        email = sanitize_email(data.get("email"))
        if not name or not email:
            return jsonify({"error": "Name and Email are required"}), 400
            
        new_result = Result(
            student_ref_id = data.get("student_id"),
            name = name,
            email = email,
            phone = data.get("phone", ""),
            activity = data.get("activity", "Form Submission"),
            timestamp = data.get("timestamp") or datetime.now().strftime("%m/%d/%Y, %I:%M:%S %p"),
            Student_ID = data.get("Student_ID") or '',
            Age = get_val_with_default(data, ["Age", "age"], 20),
            Gender = get_val_with_default(data, ["Gender", "gender"], "Male"),
            Field_of_Study = get_val_with_default(data, ["Field_of_Study", "field_of_study"], "Computer Science"),
            Study_Hours_Per_Day = get_val_with_default(data, ["Study_Hours_Per_Day", "study_hours_per_day"], 4.0),
            AI_Usage_Hours_Per_Day = get_val_with_default(data, ["AI_Usage_Hours_Per_Day", "ai_usage_hours_per_day"], 2.0),
            AI_Purpose = get_val_with_default(data, ["AI_Purpose", "ai_purpose"], "Research"),
            AI_Dependency_Score = get_val_with_default(data, ["AI_Dependency_Score", "ai_dependency_score"], 40),
            Task_Complexity_Delegated = get_val_with_default(data, ["Task_Complexity_Delegated", "task_complexity_delegated"], 30),
            Self_Reported_Learning_Rate = get_val_with_default(data, ["Self_Reported_Learning_Rate", "self_reported_learning_rate"], 7),
            Cognitive_Effort_Score = get_val_with_default(data, ["Cognitive_Effort_Score", "cognitive_effort_score"], 7),
            Burnout_Symptom_Frequency = get_val_with_default(data, ["Burnout_Symptom_Frequency", "burnout_symptom_frequency"], "Sometimes"),
            Sleep_Hours_Per_Night = get_val_with_default(data, ["Sleep_Hours_Per_Night", "sleep_hours_per_night"], 7),
            Academic_Performance_GPA = get_val_with_default(data, ["Academic_Performance_GPA", "academic_performance_gpa"], 3.2),
            dependency_type = data.get("aiType") or data.get("AI_Usage_Type") or "Dependent",
            burnout_risk = data.get("burnout") or data.get("Burnout_Risk_Level") or "High",
            career_risk = float(data.get("career") or data.get("Career_Risk_Level") or 85.0) if not isinstance(data.get("career") or data.get("Career_Risk_Level"), str) else 50.0
        )
        db.session.add(new_result)
        db.session.commit()
        
        return jsonify({
            "message": "Submission saved successfully to SQL Server",
            "id": new_result.id
        }), 201
    except Exception as e:
        return jsonify({"error": f"Database insert error: {str(e)}"}), 500

# ── COUNSELOR SUBMISSIONS (DELETE) ──
@app.route("/api/submissions", methods=["DELETE"])
def clear_submissions():
    try:
        Result.query.delete()
        db.session.commit()
        return jsonify({"message": "All submissions cleared successfully from SQL Server"})
    except Exception as e:
        return jsonify({"error": f"Database delete error: {str(e)}"}), 500

# ── COUNSELOR CSV IMPORT ──────────
@app.route("/api/submissions/upload", methods=["POST"])
def upload_csv_submissions():
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file part in the request"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No selected file"}), 400
            
        if not file.filename.endswith('.csv'):
            return jsonify({"error": "Only CSV files are supported"}), 400
            
        df = pd.read_csv(file)
        current_time = datetime.now().strftime("%m/%d/%Y, %I:%M:%S %p")
        
        imported_count = 0
        
        for _, row in df.iterrows():
            def get_val(keys, default=None):
                for k in keys:
                    for df_col in df.columns:
                        if df_col.strip().lower() == k.strip().lower():
                            val = row[df_col]
                            if pd.isna(val):
                                return default
                            if isinstance(val, (np.int64, np.int32)):
                                return int(val)
                            if isinstance(val, (np.float64, np.float32)):
                                return float(val)
                            return val
                return default

            student_id_str = get_val(['Student_ID', 'student id', 'id'])
            age = get_val(['Age', 'age'])
            gender = get_val(['Gender', 'gender'])
            field = get_val(['Field_of_Study', 'field of study', 'field'])
            study_hours = get_val(['Study_Hours_Per_Day', 'study hours'])
            ai_hours = get_val(['AI_Usage_Hours_Per_Day', 'ai usage hours', 'ai hours'])
            ai_purpose = get_val(['AI_Purpose', 'ai purpose', 'purpose'])
            dep_score = get_val(['AI_Dependency_Score', 'ai dependency score', 'dependency score'])
            complexity = get_val(['Task_Complexity_Delegated', 'task complexity'])
            learning_rate = get_val(['Self_Reported_Learning_Rate', 'learning rate'])
            cognitive_effort = get_val(['Cognitive_Effort_Score', 'cognitive effort'])
            burnout_freq = get_val(['Burnout_Symptom_Frequency', 'burnout symptom frequency', 'burnout frequency'])
            sleep_hours = get_val(['Sleep_Hours_Per_Night', 'sleep hours', 'sleep'])
            gpa = get_val(['Academic_Performance_GPA', 'gpa', 'academic performance'])
            
            ai_type = get_val(['AI_Usage_Type', 'aiType', 'ai_type', 'AI Usage Classifier'])
            burnout = get_val(['Burnout_Risk_Level', 'burnout', 'burnout risk'])
            career = get_val(['Career_Risk_Level', 'career', 'career threat'])
            
            name = get_val(['name', 'Student Name', 'student_name'])
            if not name:
                name = f"Imported Student {student_id_str}" if student_id_str else "Imported Student"
                
            email = sanitize_email(get_val(['email', 'Email Address', 'email_address']))
            if not email:
                email = f"{name.lower().replace(' ', '')}@university.edu"
                
            phone = get_val(['phone', 'Phone Number', 'phone_number'], "N/A")
            activity = get_val(['activity', 'Logged Activity'], "CSV Batch Imported")
            timestamp = get_val(['timestamp', 'Timestamp', 'Date'], current_time)
            
            # Safe career risk conversion
            if isinstance(career, str):
                career_val = 85.0 if career == 'High' else (50.0 if career == 'Medium' else 15.0)
            else:
                career_val = float(career) if career is not None else 50.0

            new_result = Result(
                name = name,
                email = email,
                phone = phone,
                activity = activity,
                timestamp = timestamp,
                Student_ID = str(student_id_str) if student_id_str else '',
                Age = age,
                Gender = gender,
                Field_of_Study = field,
                Study_Hours_Per_Day = study_hours,
                AI_Usage_Hours_Per_Day = ai_hours,
                AI_Purpose = ai_purpose,
                AI_Dependency_Score = dep_score,
                Task_Complexity_Delegated = complexity,
                Self_Reported_Learning_Rate = learning_rate,
                Cognitive_Effort_Score = cognitive_effort,
                Burnout_Symptom_Frequency = burnout_freq,
                Sleep_Hours_Per_Night = sleep_hours,
                Academic_Performance_GPA = gpa,
                dependency_type = ai_type,
                burnout_risk = burnout,
                career_risk = career_val
            )
            db.session.add(new_result)
            imported_count += 1
            
        db.session.commit()
        return jsonify({
            "message": f"Successfully imported {imported_count} submissions into SQL Server",
            "imported_count": imported_count
        }), 201
    except Exception as e:
        return jsonify({"error": f"CSV upload error: {str(e)}"}), 500

# ── STATS DASHBOARD ───────────────
@app.route("/api/statistics", methods=["GET"])
def get_statistics():
    if not os.path.exists(DATASET_PATH):
        return jsonify({"error": "Dataset CSV file not found."}), 404
        
    try:
        df = pd.read_csv(DATASET_PATH)
        
        # Query results from the SQL database to make statistics dynamic
        db_results = Result.query.all()
        if db_results:
            db_records = []
            for r in db_results:
                # Map career risk float to category
                career_risk_level = "Low"
                if r.career_risk is not None:
                    if r.career_risk >= 70:
                        career_risk_level = "High"
                    elif r.career_risk >= 35:
                        career_risk_level = "Medium"
                
                # Normalize GPA to 4.0 scale if it is from 10.0 scale
                gpa = r.Academic_Performance_GPA if r.Academic_Performance_GPA is not None else 3.2
                if gpa > 4.0:
                    gpa = round(gpa * 0.4, 2)
                
                db_records.append({
                    'Student_ID': r.Student_ID or f"STU_DB_{r.id}",
                    'Age': r.Age if r.Age is not None else 20,
                    'Gender': r.Gender or 'Male',
                    'Field_of_Study': r.Field_of_Study or 'Computer Science',
                    'Study_Hours_Per_Day': r.Study_Hours_Per_Day if r.Study_Hours_Per_Day is not None else 4.0,
                    'AI_Usage_Hours_Per_Day': r.AI_Usage_Hours_Per_Day if r.AI_Usage_Hours_Per_Day is not None else 2.0,
                    'AI_Purpose': r.AI_Purpose or 'Research',
                    'AI_Dependency_Score': r.AI_Dependency_Score if r.AI_Dependency_Score is not None else 40,
                    'Task_Complexity_Delegated': r.Task_Complexity_Delegated if r.Task_Complexity_Delegated is not None else 30,
                    'Self_Reported_Learning_Rate': r.Self_Reported_Learning_Rate if r.Self_Reported_Learning_Rate is not None else 7,
                    'Cognitive_Effort_Score': r.Cognitive_Effort_Score if r.Cognitive_Effort_Score is not None else 7,
                    'Burnout_Symptom_Frequency': r.Burnout_Symptom_Frequency or 'Sometimes',
                    'Sleep_Hours_Per_Night': r.Sleep_Hours_Per_Night if r.Sleep_Hours_Per_Night is not None else 7,
                    'Academic_Performance_GPA': gpa,
                    'AI_Usage_Type': r.dependency_type or 'Smart User',
                    'Burnout_Risk_Level': r.burnout_risk or 'Medium',
                    'Career_Risk_Level': career_risk_level
                })
            df_db = pd.DataFrame(db_records)
            df = pd.concat([df, df_db], ignore_index=True)
            
        # Get dynamic query parameters
        field_filter = request.args.get('field_of_study', '')
        gpa_min = request.args.get('gpa_min', type=float)
        gpa_max = request.args.get('gpa_max', type=float)
        
        # Apply filters to combined dataframe
        if field_filter and field_filter.lower() != 'all':
            df = df[df['Field_of_Study'].str.lower() == field_filter.lower()]
        if gpa_min is not None:
            df = df[df['Academic_Performance_GPA'] >= gpa_min]
        if gpa_max is not None:
            df = df[df['Academic_Performance_GPA'] <= gpa_max]
            
        # Summary counts
        total_students = len(df)
        if total_students == 0:
            return jsonify({
                "total_students": 0,
                "counts_usage": {},
                "counts_burnout": {},
                "counts_career": {},
                "avg_by_class": {
                    "Non-User": { "Academic_Performance_GPA": 0.0, "Study_Hours_Per_Day": 0.0, "Sleep_Hours_Per_Night": 0.0, "AI_Dependency_Score": 0.0, "Cognitive_Effort_Score": 0.0, "Self_Reported_Learning_Rate": 0.0 },
                    "Smart User": { "Academic_Performance_GPA": 0.0, "Study_Hours_Per_Day": 0.0, "Sleep_Hours_Per_Night": 0.0, "AI_Dependency_Score": 0.0, "Cognitive_Effort_Score": 0.0, "Self_Reported_Learning_Rate": 0.0 },
                    "Dependent": { "Academic_Performance_GPA": 0.0, "Study_Hours_Per_Day": 0.0, "Sleep_Hours_Per_Night": 0.0, "AI_Dependency_Score": 0.0, "Cognitive_Effort_Score": 0.0, "Self_Reported_Learning_Rate": 0.0 }
                },
                "field_burnout": {},
                "purpose_dep": {},
                "scatter_data": []
            })
            
        counts_usage = df['AI_Usage_Type'].value_counts().to_dict()
        counts_burnout = df['Burnout_Risk_Level'].value_counts().to_dict()
        counts_career = df['Career_Risk_Level'].value_counts().to_dict()
        
        # Average statistics by class
        avg_by_class = df.groupby('AI_Usage_Type')[['Academic_Performance_GPA', 'Study_Hours_Per_Day', 'AI_Dependency_Score', 'Cognitive_Effort_Score', 'Self_Reported_Learning_Rate', 'Sleep_Hours_Per_Night']].mean()
        avg_by_class_dict = avg_by_class.to_dict(orient='index')
        
        # Fill missing archetype keys in case filtering removed them
        for cls in ["Non-User", "Smart User", "Dependent"]:
            if cls not in avg_by_class_dict:
                avg_by_class_dict[cls] = {
                    'Academic_Performance_GPA': 0.0,
                    'Study_Hours_Per_Day': 0.0,
                    'AI_Dependency_Score': 0.0,
                    'Cognitive_Effort_Score': 0.0,
                    'Self_Reported_Learning_Rate': 0.0,
                    'Sleep_Hours_Per_Night': 0.0
                }
        
        # Field of study breakdowns
        field_burnout = df.groupby(['Field_of_Study', 'Burnout_Risk_Level']).size().unstack(fill_value=0).to_dict(orient='index')
        
        # AI Purpose vs Dependency
        purpose_dep = df.groupby('AI_Purpose')['AI_Dependency_Score'].mean().to_dict()
        
        # Correlation sample for scatter plot (AI Dependency vs Cognitive Effort)
        scatter_data = df.sample(n=min(100, len(df)), random_state=42)[['AI_Dependency_Score', 'Cognitive_Effort_Score', 'Academic_Performance_GPA', 'AI_Usage_Type']].to_dict(orient='records')
        
        return jsonify({
            "total_students": total_students,
            "counts_usage": counts_usage,
            "counts_burnout": counts_burnout,
            "counts_career": counts_career,
            "avg_by_class": avg_by_class_dict,
            "field_burnout": field_burnout,
            "purpose_dep": purpose_dep,
            "scatter_data": scatter_data
        })
    except Exception as e:
        return jsonify({"error": f"Stats generation error: {str(e)}"}), 500


# ── PDF GENERATOR ENDPOINT ─────────
@app.route("/api/alert/pdf", methods=["POST"])
def create_pdf_report_endpoint():
    try:
        cleanup_old_reports()
        data = request.json
        name = data.get("name", "Student_Assessment")
        inputs = data.get("inputs")
        predictions = data.get("predictions")
        
        preds_mapped = {
            'AI_Usage_Type': predictions.get('AI_Usage_Type') or predictions.get('dependency_type'),
            'Burnout_Risk_Level': predictions.get('Burnout_Risk_Level') or predictions.get('burnout_risk'),
            'Career_Risk_Level': str(predictions.get('Career_Risk_Level') or predictions.get('career_risk'))
        }
        
        temp_pdf = f"report_{name.replace(' ', '_')}.pdf"
        inputs_dict = inputs or {}
        inputs_dict['Name'] = name
        generate_pdf_report(inputs_dict, preds_mapped, temp_pdf)
        
        return send_file(
            temp_pdf, 
            mimetype="application/pdf", 
            as_attachment=True, 
            download_name=f"AI_Trap_Report_{name.replace(' ', '_')}.pdf"
        )
    except Exception as e:
        return jsonify({"error": f"PDF generation error: {str(e)}"}), 500

# ── EMAIL DISPATCH ─────────────────
@app.route("/api/alert/email", methods=["POST"])
def trigger_email():
    try:
        data = request.json
        name = data.get("name", "Student")
        email = sanitize_email(data.get("email"))
        inputs = data.get("inputs")
        predictions = data.get("predictions")
        
        # Map predictions
        preds_mapped = {
            'AI_Usage_Type': predictions.get('AI_Usage_Type') or predictions.get('dependency_type'),
            'Burnout_Risk_Level': predictions.get('Burnout_Risk_Level') or predictions.get('burnout_risk'),
            'Career_Risk_Level': str(predictions.get('Career_Risk_Level') or predictions.get('career_risk'))
        }
        
        # Generate temporary PDF to attach
        temp_pdf = f"report_temp_{name.replace(' ', '_')}.pdf"
        inputs_dict = inputs or {}
        inputs_dict['Name'] = name
        generate_pdf_report(inputs_dict, preds_mapped, temp_pdf)
        
        # Dispatch email alert
        result = send_email_alert(
            name, 
            email, 
            preds_mapped['AI_Usage_Type'], 
            preds_mapped['Burnout_Risk_Level'], 
            preds_mapped['Career_Risk_Level'], 
            pdf_path=temp_pdf,
            dependency_score=inputs.get('AI_Dependency_Score') or inputs.get('ai_dependency_score'),
            study_hours=inputs.get('Study_Hours_Per_Day') or inputs.get('study_hours_per_day'),
            ai_hours=inputs.get('AI_Usage_Hours_Per_Day') or inputs.get('ai_usage_hours_per_day'),
            sleep_hours=inputs.get('Sleep_Hours_Per_Night') or inputs.get('sleep_hours_per_night')
        )
        
        # Clean up PDF immediately
        if os.path.exists(temp_pdf):
            try:
                os.remove(temp_pdf)
            except Exception:
                pass
                
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": f"Email dispatch error: {str(e)}"}), 500



# ── SANDBOXED EMAILS MANAGEMENT ────
@app.route("/api/alert/emails", methods=["GET"])
def get_sandboxed_emails():
    try:
        emails = []
        emails_dir = os.path.join(BASE_DIR, "sent_emails")
        if os.path.exists(emails_dir):
            for filename in os.listdir(emails_dir):
                if filename.endswith(".html"):
                    filepath = os.path.join(emails_dir, filename)
                    with open(filepath, "r", encoding="utf-8") as f:
                        content = f.read()
                    
                    # Parse date from filename: format is safe_email_YYYYMMDD_HHMMSS.html
                    parts = filename[:-5].split("_")
                    date_str = "Unknown"
                    if len(parts) >= 3:
                        time_part = parts[-1]
                        date_part = parts[-2]
                        try:
                            dt = datetime.strptime(f"{date_part}_{time_part}", "%Y%m%d_%H%M%S")
                            date_str = dt.strftime("%Y-%m-%d %I:%M:%S %p")
                        except Exception:
                            pass
                            
                    # Reconstruct To address
                    to_addr = "unknown@example.com"
                    if "_at_" in filename:
                        try:
                            file_no_ext = filename[:-5]
                            email_part = file_no_ext.rsplit("_", 2)[0] # Extract the email prefix part
                            to_addr = email_part.replace("_at_", "@").replace("_", ".")
                        except Exception:
                            pass
                            
                    emails.append({
                        "id": filename,
                        "filename": filename,
                        "date": date_str,
                        "content": content,
                        "to": to_addr,
                        "subject": f"AI-Trap Diagnostic Assessment Report"
                    })
            # Sort by filename descending (newest first)
            emails.sort(key=lambda x: x["filename"], reverse=True)
        return jsonify(emails)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/alert/emails/<filename>", methods=["DELETE"])
def delete_sandboxed_email(filename):
    try:
        if ".." in filename or "/" in filename or "\\" in filename:
            return jsonify({"error": "Invalid filename"}), 400
        emails_dir = os.path.join(BASE_DIR, "sent_emails")
        filepath = os.path.join(emails_dir, filename)
        if os.path.exists(filepath):
            os.remove(filepath)
            return jsonify({"success": True, "message": "Email deleted successfully"})
        return jsonify({"error": "File not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/alert/emails/clear", methods=["POST"])
def clear_sandboxed_emails():
    try:
        emails_dir = os.path.join(BASE_DIR, "sent_emails")
        count = 0
        if os.path.exists(emails_dir):
            for filename in os.listdir(emails_dir):
                if filename.endswith(".html"):
                    os.remove(os.path.join(emails_dir, filename))
                    count += 1
        return jsonify({"success": True, "message": f"Successfully cleared {count} emails"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ── SYSTEM CREDENTIALS SETTINGS ────
@app.route("/api/settings", methods=["GET"])
def get_settings():
    try:
        return jsonify({
            "SMTP_HOST": os.environ.get("SMTP_HOST", ""),
            "SMTP_PORT": os.environ.get("SMTP_PORT", "587"),
            "SMTP_SENDER": os.environ.get("SMTP_SENDER", ""),
            "SMTP_USER": os.environ.get("SMTP_USER", ""),
            "SMTP_PASSWORD": "••••••••" if os.environ.get("SMTP_PASSWORD") else ""
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/settings", methods=["POST"])
def save_settings():
    try:
        data = request.json
        if not data:
            return jsonify({"error": "No data provided"}), 400
            
        env_updates = {}
        for key in ["SMTP_HOST", "SMTP_PORT", "SMTP_SENDER", "SMTP_USER", "SMTP_PASSWORD"]:
            val = data.get(key)
            if val is not None:
                if val == "••••••••": # Ignore placeholder masking
                    continue
                os.environ[key] = str(val).strip()
                env_updates[key] = str(val).strip()
                
        # Write to .env file to persist settings
        env_path = os.path.join(BASE_DIR, ".env")
        lines = []
        if os.path.exists(env_path):
            with open(env_path, "r", encoding="utf-8") as f:
                lines = f.readlines()
                
        new_lines = []
        keys_written = set()
        
        for line in lines:
            stripped = line.strip()
            # If line is blank or is a comment, keep it as is
            if not stripped or stripped.startswith("#"):
                # Check if it matches a commented key we want to update
                matched_key = None
                for key in env_updates:
                    if stripped.startswith(f"# {key}=") or stripped.startswith(f"#{key}="):
                        matched_key = key
                        break
                if matched_key:
                    new_lines.append(f"{matched_key}={env_updates[matched_key]}\n")
                    keys_written.add(matched_key)
                else:
                    new_lines.append(line)
            else:
                # Active config line: key=val
                if "=" in stripped:
                    parts = stripped.split("=", 1)
                    key = parts[0].strip()
                    if key in env_updates:
                        new_lines.append(f"{key}={env_updates[key]}\n")
                        keys_written.add(key)
                    else:
                        new_lines.append(line)
                else:
                    new_lines.append(line)
                    
        # Append keys that were not in .env originally
        for key, val in env_updates.items():
            if key not in keys_written:
                new_lines.append(f"{key}={val}\n")
                
        with open(env_path, "w", encoding="utf-8") as f:
            f.writelines(new_lines)
            
        print(f"[INFO] System settings updated dynamically: {list(env_updates.keys())}")
        return jsonify({"success": True, "message": "Credentials updated successfully and saved to .env"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ── DOWNLOAD DATASET CSV ───────────
@app.route("/api/dataset", methods=["GET"])
def download_dataset():
    if not os.path.exists(DATASET_PATH):
        return jsonify({"error": "Dataset CSV file not found."}), 404
    return send_file(DATASET_PATH, mimetype="text/csv", as_attachment=True, download_name="student_ai_dependency_dataset.csv")

# ── COUNSELOR INTERVENTION UPDATE ──
@app.route("/api/submissions/<int:submission_id>/intervention", methods=["POST"])
def update_intervention(submission_id):
    try:
        data = request.json
        if not data:
            return jsonify({"error": "No data provided"}), 400
            
        res = Result.query.get(submission_id)
        if not res:
            return jsonify({"error": "Submission not found"}), 404
            
        if 'status' in data:
            res.status = data['status']
        if 'intervention_notes' in data:
            res.intervention_notes = data['intervention_notes']
            
        db.session.commit()
        return jsonify({
            "success": True,
            "message": "Intervention details updated successfully.",
            "status": res.status,
            "intervention_notes": res.intervention_notes
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ── STUDENT DAILY GOALS API ────────
@app.route("/api/goals/<int:student_id>", methods=["GET"])
def get_goals(student_id):
    try:
        date_filter = request.args.get('date')
        query = Goal.query.filter_by(student_id=student_id)
        if date_filter:
            query = query.filter_by(date=date_filter)
        goals = query.order_by(Goal.id.asc()).all()
        
        return jsonify({
            "success": True,
            "goals": [{
                "id": g.id,
                "student_id": g.student_id,
                "title": g.title,
                "target_val": g.target_val,
                "current_val": g.current_val,
                "completed": g.completed,
                "date": g.date
            } for g in goals]
        })
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@app.route("/api/goals", methods=["POST"])
def create_goal():
    try:
        data = request.json
        if not data or 'student_id' not in data or 'title' not in data or 'target_val' not in data or 'date' not in data:
            return jsonify({"success": False, "message": "Missing required fields"}), 400
            
        new_goal = Goal(
            student_id=int(data['student_id']),
            title=data['title'],
            target_val=float(data['target_val']),
            current_val=float(data.get('current_val', 0.0)),
            completed=bool(data.get('completed', False)),
            date=data['date']
        )
        db.session.add(new_goal)
        db.session.commit()
        return jsonify({
            "success": True,
            "message": "Goal created successfully",
            "goal": {
                "id": new_goal.id,
                "student_id": new_goal.student_id,
                "title": new_goal.title,
                "target_val": new_goal.target_val,
                "current_val": new_goal.current_val,
                "completed": new_goal.completed,
                "date": new_goal.date
            }
        }), 201
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@app.route("/api/goals/<int:goal_id>", methods=["PUT"])
def update_goal(goal_id):
    try:
        data = request.json
        goal = Goal.query.get(goal_id)
        if not goal:
            return jsonify({"success": False, "message": "Goal not found"}), 404
            
        if 'current_val' in data:
            goal.current_val = float(data['current_val'])
        if 'completed' in data:
            goal.completed = bool(data['completed'])
        if 'title' in data:
            goal.title = data['title']
        if 'target_val' in data:
            goal.target_val = float(data['target_val'])
            
        db.session.commit()
        return jsonify({
            "success": True,
            "message": "Goal updated successfully",
            "goal": {
                "id": goal.id,
                "student_id": goal.student_id,
                "title": goal.title,
                "target_val": goal.target_val,
                "current_val": goal.current_val,
                "completed": goal.completed,
                "date": goal.date
            }
        })
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@app.route("/api/goals/<int:goal_id>", methods=["DELETE"])
def delete_goal(goal_id):
    try:
        goal = Goal.query.get(goal_id)
        if not goal:
            return jsonify({"success": False, "message": "Goal not found"}), 404
            
        db.session.delete(goal)
        db.session.commit()
        return jsonify({"success": True, "message": "Goal deleted successfully"})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000, debug=True)
