import os
import random
import pandas as pd
import numpy as np
import joblib
from sklearn.preprocessing import OneHotEncoder, StandardScaler, LabelEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier

# Paths relative to this script
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")
os.makedirs(MODELS_DIR, exist_ok=True)

DEP_MODEL_PATH = os.path.join(MODELS_DIR, "dependency_model.pkl")
BURN_MODEL_PATH = os.path.join(MODELS_DIR, "burnout_model.pkl")
CAREER_MODEL_PATH = os.path.join(MODELS_DIR, "career_risk_model.pkl")
LE_DEP_PATH = os.path.join(MODELS_DIR, "le_dep.pkl")
LE_BURN_PATH = os.path.join(MODELS_DIR, "le_burn.pkl")

# Dataset path in the Backend directory
DATASET_PATH = os.path.join(BASE_DIR, "student_ai_dependency_dataset.csv")

def generate_dataset(output_path="student_ai_dependency_dataset.csv"):
    np.random.seed(42)
    random.seed(42)
    
    n_samples = 500
    
    fields = ['Computer Science', 'Engineering', 'Business', 'Sciences', 'Arts', 'Medical']
    purposes = ['Code Generation', 'Essay Writing', 'Research', 'Solving Homework', 'Exam Prep', 'None']
    genders = ['Male', 'Female', 'Non-binary']
    burnout_frequencies = ['Never', 'Rarely', 'Sometimes', 'Frequently', 'Always']
    
    data = []
    
    for i in range(1, n_samples + 1):
        student_id = f"STU{i:03d}"
        age = int(np.random.choice(range(18, 26), p=[0.1, 0.2, 0.25, 0.2, 0.12, 0.07, 0.04, 0.02]))
        gender = random.choice(genders)
        field = np.random.choice(fields, p=[0.3, 0.25, 0.15, 0.12, 0.1, 0.08])
        
        # Decide student class: 0 = Non-User, 1 = Smart User, 2 = Dependent
        # We will split them roughly: 15% Non-User, 45% Smart User, 40% Dependent
        student_class = np.random.choice([0, 1, 2], p=[0.15, 0.45, 0.40])
        
        if student_class == 0: # Non-User
            ai_usage_hours = round(random.uniform(0.0, 0.5), 1)
            ai_purpose = 'None'
            ai_dependency = int(random.uniform(0, 10))
            complexity_delegated = int(random.uniform(0, 5))
            learning_rate = int(random.choice([6, 7, 8, 9, 10]))
            cognitive_effort = int(random.choice([7, 8, 9, 10]))
            study_hours = round(random.uniform(3.0, 8.0), 1)
            sleep_hours = int(random.choice([6, 7, 8, 9]))
            
            # GPA
            gpa = round(random.uniform(2.8, 4.0), 2)
            
            # Burnout risk based on study/sleep
            ratio = (study_hours / sleep_hours)
            if ratio > 1.2:
                burnout_freq = np.random.choice(burnout_frequencies, p=[0.05, 0.15, 0.35, 0.35, 0.10])
            else:
                burnout_freq = np.random.choice(burnout_frequencies, p=[0.30, 0.40, 0.20, 0.08, 0.02])
                
            ai_usage_type = 'Non-User'
            
        elif student_class == 1: # Smart User
            ai_usage_hours = round(random.uniform(1.0, 3.0), 1)
            ai_purpose = random.choice(['Code Generation', 'Research', 'Exam Prep'])
            if field == 'Computer Science' or field == 'Engineering':
                ai_purpose = np.random.choice(['Code Generation', 'Research', 'Exam Prep'], p=[0.6, 0.2, 0.2])
            
            ai_dependency = int(random.uniform(20, 50))
            complexity_delegated = int(random.uniform(10, 40))
            learning_rate = int(random.choice([7, 8, 9, 10]))
            cognitive_effort = int(random.choice([6, 7, 8, 9]))
            study_hours = round(random.uniform(2.5, 6.0), 1)
            sleep_hours = int(random.choice([6, 7, 8]))
            gpa = round(random.uniform(3.2, 4.0), 2)
            
            # Moderate burnout (AI saves time!)
            burnout_freq = np.random.choice(burnout_frequencies, p=[0.25, 0.45, 0.20, 0.08, 0.02])
            ai_usage_type = 'Smart User'
            
        else: # Dependent User
            ai_usage_hours = round(random.uniform(4.0, 8.0), 1)
            ai_purpose = random.choice(['Solving Homework', 'Essay Writing', 'Code Generation'])
            if field == 'Arts' or field == 'Business':
                ai_purpose = np.random.choice(['Essay Writing', 'Solving Homework', 'Research'], p=[0.5, 0.3, 0.2])
                
            ai_dependency = int(random.uniform(65, 100))
            complexity_delegated = int(random.uniform(60, 100))
            learning_rate = int(random.choice([1, 2, 3, 4, 5]))
            cognitive_effort = int(random.choice([1, 2, 3, 4]))
            study_hours = round(random.uniform(1.0, 4.5), 1)
            sleep_hours = int(random.choice([4, 5, 6, 7]))
            
            # GPA can be fake high but exams are lower, let's say average 2.2 to 3.4
            gpa = round(random.uniform(2.0, 3.4), 2)
            
            # High burnout from anxiety & lack of understanding, plus sleep deprivation
            if sleep_hours <= 5:
                burnout_freq = np.random.choice(burnout_frequencies, p=[0.01, 0.04, 0.15, 0.45, 0.35])
            else:
                burnout_freq = np.random.choice(burnout_frequencies, p=[0.05, 0.10, 0.30, 0.35, 0.20])
                
            ai_usage_type = 'Dependent'
            
        # Target 2: Burnout Risk Level (Low, Medium, High)
        # Based on Burnout Symptom Frequency & sleep & learning rate
        burnout_score = 0
        if burnout_freq == 'Always': burnout_score += 4
        elif burnout_freq == 'Frequently': burnout_score += 3
        elif burnout_freq == 'Sometimes': burnout_score += 2
        elif burnout_freq == 'Rarely': burnout_score += 1
        
        if sleep_hours <= 5: burnout_score += 2
        elif sleep_hours >= 8: burnout_score -= 1
        
        if study_hours > 7.0: burnout_score += 1
        
        # Calculate Risk Level
        if burnout_score >= 4:
            burnout_risk = 'High'
        elif burnout_score >= 2:
            burnout_risk = 'Medium'
        else:
            burnout_risk = 'Low'
            
        # Target 3: Career Risk Level (Low, Medium, High)
        # Determined by cognitive effort, learning rate, GPA, and AI dependency
        career_score = 0
        
        # Dependency harms job readiness
        if ai_dependency > 75: career_score += 3
        elif ai_dependency > 50: career_score += 1
        
        # Underthinking harms careers
        if cognitive_effort < 4: career_score += 3
        elif cognitive_effort < 6: career_score += 1
        
        # Learning rate is crucial
        if learning_rate < 4: career_score += 3
        elif learning_rate < 7: career_score += 1
        
        # GPA impact
        if gpa < 2.5: career_score += 2
        elif gpa < 3.0: career_score += 1
        
        # Determine Career Risk Level
        if career_score >= 6:
            career_risk = 'High'
        elif career_score >= 3:
            career_risk = 'Medium'
        else:
            career_risk = 'Low'
            
        data.append({
            'Student_ID': student_id,
            'Age': age,
            'Gender': gender,
            'Field_of_Study': field,
            'Study_Hours_Per_Day': study_hours,
            'AI_Usage_Hours_Per_Day': ai_usage_hours,
            'AI_Purpose': ai_purpose,
            'AI_Dependency_Score': ai_dependency,
            'Task_Complexity_Delegated': complexity_delegated,
            'Self_Reported_Learning_Rate': learning_rate,
            'Cognitive_Effort_Score': cognitive_effort,
            'Burnout_Symptom_Frequency': burnout_freq,
            'Sleep_Hours_Per_Night': sleep_hours,
            'Academic_Performance_GPA': gpa,
            'AI_Usage_Type': ai_usage_type,
            'Burnout_Risk_Level': burnout_risk,
            'Career_Risk_Level': career_risk
        })
        
    df = pd.DataFrame(data)
    df.to_csv(output_path, index=False)
    print(f"Generated synthetic dataset with {len(df)} rows and {len(df.columns)} columns at '{output_path}'.")
    return df

def train_and_save_models():
    print(f"[predict.py] Checking for dataset at: {DATASET_PATH}")
    if not os.path.exists(DATASET_PATH):
        print("[predict.py] Generating dataset...")
        generate_dataset(DATASET_PATH)
    
    print("[predict.py] Loading dataset for model training...")
    df = pd.read_csv(DATASET_PATH)
    
    features = [
        'Age', 'Gender', 'Field_of_Study', 'Study_Hours_Per_Day',
        'AI_Usage_Hours_Per_Day', 'AI_Purpose', 'AI_Dependency_Score',
        'Task_Complexity_Delegated', 'Self_Reported_Learning_Rate',
        'Cognitive_Effort_Score', 'Burnout_Symptom_Frequency',
        'Sleep_Hours_Per_Night', 'Academic_Performance_GPA'
    ]
    
    X = df[features]
    categorical_cols = ['Gender', 'Field_of_Study', 'AI_Purpose', 'Burnout_Symptom_Frequency']
    numerical_cols = [c for c in features if c not in categorical_cols]
    
    preprocessor = ColumnTransformer(
        transformers=[
            ('num', StandardScaler(), numerical_cols),
            ('cat', OneHotEncoder(handle_unknown='ignore', sparse_output=False), categorical_cols)
        ]
    )
    
    print("[predict.py] Fitting target encoders...")
    # Train and save le_dep.pkl
    le_dep = LabelEncoder()
    y_dep = le_dep.fit_transform(df['AI_Usage_Type'])
    joblib.dump(le_dep, LE_DEP_PATH)
    
    # Train and save le_burn.pkl
    le_burn = LabelEncoder()
    y_burn = le_burn.fit_transform(df['Burnout_Risk_Level'])
    joblib.dump(le_burn, LE_BURN_PATH)
    
    # Train dependency model
    print("[predict.py] Training dependency model...")
    pipeline_dep = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('classifier', RandomForestClassifier(n_estimators=100, random_state=42, max_depth=8))
    ])
    pipeline_dep.fit(X, y_dep)
    joblib.dump(pipeline_dep, DEP_MODEL_PATH)
    
    # Train burnout model
    print("[predict.py] Training burnout model...")
    pipeline_burn = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('classifier', RandomForestClassifier(n_estimators=100, random_state=42, max_depth=8))
    ])
    pipeline_burn.fit(X, y_burn)
    joblib.dump(pipeline_burn, BURN_MODEL_PATH)
    
    # Train career risk model
    print("[predict.py] Training career risk model...")
    pipeline_career = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('classifier', RandomForestClassifier(n_estimators=100, random_state=42, max_depth=8))
    ])
    pipeline_career.fit(X, df['Career_Risk_Level'])
    joblib.dump(pipeline_career, CAREER_MODEL_PATH)
    
    print("[predict.py] Models and encoders successfully saved.")

# Check and initialize
required_files = [DEP_MODEL_PATH, BURN_MODEL_PATH, CAREER_MODEL_PATH, LE_DEP_PATH, LE_BURN_PATH]
if any(not os.path.exists(f) for f in required_files):
    train_and_save_models()

# Load models and encoders
print("[predict.py] Loading models and encoders into memory...")
dependency_model = joblib.load(DEP_MODEL_PATH)
burnout_model = joblib.load(BURN_MODEL_PATH)
career_risk_model = joblib.load(CAREER_MODEL_PATH)
le_dep = joblib.load(LE_DEP_PATH)
le_burn = joblib.load(LE_BURN_PATH)

def predict_student_risks(data_dict):
    """
    Given a student inputs dictionary from the React frontend, e.g.:
    {
      'Age': 20,
      'Gender': 'Male',
      ...
    }
    Return (ai_usage_type, burnout_risk, career_risk)
    """
    df_input = pd.DataFrame([data_dict])
    
    dep_pred_encoded = dependency_model.predict(df_input)[0]
    dep_pred = le_dep.inverse_transform([dep_pred_encoded])[0]
    
    burn_pred_encoded = burnout_model.predict(df_input)[0]
    burn_pred = le_burn.inverse_transform([burn_pred_encoded])[0]
    
    career_pred = career_risk_model.predict(df_input)[0]
    
    return dep_pred, burn_pred, career_pred

def get_val_with_default(data, keys, default):
    for k in keys:
        val = data.get(k)
        if val is not None:
            try:
                if isinstance(default, int):
                    return int(val)
                if isinstance(default, float):
                    return float(val)
                return val
            except (ValueError, TypeError):
                pass
    return default

def predict_all(data):
    # Mapping from user's alternate or lowercase keys to the exact model feature names
    mapped = {}
    mapped['Age'] = get_val_with_default(data, ['Age', 'age'], 20)
    mapped['Gender'] = get_val_with_default(data, ['Gender', 'gender'], 'Male')
    mapped['Field_of_Study'] = get_val_with_default(data, ['Field_of_Study', 'field_of_study', 'field'], 'Computer Science')
    
    # study hours
    mapped['Study_Hours_Per_Day'] = get_val_with_default(data, ['Study_Hours_Per_Day', 'study_hours_per_day', 'study_hours'], 4.0)
    
    # ai usage hours
    mapped['AI_Usage_Hours_Per_Day'] = get_val_with_default(data, ['AI_Usage_Hours_Per_Day', 'ai_usage_hours_per_day', 'daily_ai_usage_hrs', 'ai_hours'], 2.0)
    
    mapped['AI_Purpose'] = get_val_with_default(data, ['AI_Purpose', 'ai_purpose'], 'Research')
    
    # dependency and complexity scores
    mapped['AI_Dependency_Score'] = get_val_with_default(data, ['AI_Dependency_Score', 'ai_dependency_score'], 40)
    mapped['Task_Complexity_Delegated'] = get_val_with_default(data, ['Task_Complexity_Delegated', 'task_complexity_delegated'], 30)
    
    # learning and effort
    mapped['Self_Reported_Learning_Rate'] = get_val_with_default(data, ['Self_Reported_Learning_Rate', 'self_reported_learning_rate', 'motivation_level'], 7)
    mapped['Cognitive_Effort_Score'] = get_val_with_default(data, ['Cognitive_Effort_Score', 'cognitive_effort_score', 'code_without_ai_score'], 7)
    
    # burnout frequency
    mapped['Burnout_Symptom_Frequency'] = get_val_with_default(data, ['Burnout_Symptom_Frequency', 'burnout_symptom_frequency'], 'Sometimes')
    
    # sleep
    mapped['Sleep_Hours_Per_Night'] = get_val_with_default(data, ['Sleep_Hours_Per_Night', 'sleep_hours_per_night', 'sleep_hrs', 'sleep_hours'], 7)
    
    # gpa
    gpa_val = get_val_with_default(data, ['Academic_Performance_GPA', 'academic_performance_gpa', 'gpa'], 3.2)

    # Normalize GPA to a 4.0 scale if it is on a 10.0 scale
    try:
        gpa_scale_input = data.get('GPA_Scale') or data.get('gpa_scale')
        gpa_scale = float(gpa_scale_input) if gpa_scale_input is not None else (10.0 if gpa_val > 4.0 else 4.0)
    except (ValueError, TypeError):
        gpa_scale = 10.0 if gpa_val > 4.0 else 4.0

    if gpa_scale == 10.0:
        mapped['Academic_Performance_GPA'] = round((gpa_val / 10.0) * 4.0, 2)
    else:
        mapped['Academic_Performance_GPA'] = gpa_val

    # Predict
    dep_label, burn_label, career_pred = predict_student_risks(mapped)
    
    # Map career_pred (string classification) to numeric score/float if needed by backend table
    if isinstance(career_pred, str):
        mapping = {'High': 85.0, 'Medium': 50.0, 'Low': 15.0}
        career_risk_val = mapping.get(career_pred, 50.0)
    else:
        career_risk_val = float(career_pred)

    return {
        'dependency_type': dep_label,
        'burnout_risk': burn_label,
        'career_risk': round(career_risk_val, 1)
    }

