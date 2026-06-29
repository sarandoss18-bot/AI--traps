import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
import urllib.parse
from datetime import datetime

# Directory for sandboxed emails
SENT_EMAILS_DIR = "sent_emails"
os.makedirs(SENT_EMAILS_DIR, exist_ok=True)

# 30-day Recovery Plans mapped by AI Dependency Type and Burnout level
def get_personalized_recovery_plan(usage_type, burnout_risk, career_risk):
    plan = []
    
    if usage_type == "Dependent":
        plan.extend([
            ("Days 1-5: The Detox", "De-delegate your tasks. Stop using AI for writing essays or direct code copy-pasting. Spend these 5 days brainstorming all writing and coding problems on physical paper first for 15 minutes before opening any editor."),
            ("Days 6-10: Sandbox Coding & Writing", "Use AI ONLY as an explainer, not a generator. When writing code or text, read the AI's answer, close the AI window, and type/write the solution from memory. If you get stuck, study the concept, don't copy the output."),
            ("Days 11-20: Active Recall Blocks", "Set up 1-hour study sessions. Turn off internet access for 45 minutes, focus purely on cognitive problem-solving, and then use the remaining 15 minutes for research and validation."),
            ("Days 21-30: Structural Independence", "Formulate projects from scratch. Build a small project or write a short paper without opening ChatGPT once. Prove to yourself you can execute complex logic independently.")
        ])
    elif usage_type == "Smart User":
        plan.extend([
            ("Days 1-5: Boundary Setting", "Audit your AI usage. Identify where you use AI productively vs where you use it just to save minor effort. Set explicit limits on search-related AI prompts."),
            ("Days 6-15: Deep Work Extension", "Increase your continuous focus time. Spend 90-minute blocks working without checking AI. Make it a goal to solve edge cases manually before consulting tools."),
            ("Days 16-30: High Complexity Tasks", "Challenge yourself with higher-complexity problems. Use AI to critique your completed architecture rather than suggesting the initial structure.")
        ])
    else: # Non-User
        plan.extend([
            ("Days 1-10: Intentional Adoption", "Learn to integrate AI tools for brainstorming and boilerplate reduction. Spend 30 minutes a day learning how to write prompt structures that act as personal tutors."),
            ("Days 11-20: Research Acceleration", "Use AI to explain advanced research papers or concepts. Paste complex math or logic and ask the AI to explain it in simple terms to speed up your learning curve."),
            ("Days 21-30: Hybrid Workflows", "Establish a healthy workflow where you write code or outlines first, and use AI to perform proofreading, test-case generation, or refactoring.")
        ])
        
    if burnout_risk == "High" or burnout_risk == "Medium":
        plan.append(("Rest & Reconnection", "Incorporate the 20-20-20 rule: Every 20 minutes look at something 20 feet away for 20 seconds. Take 15-minute walks outside without any screens. Restore a strict 7-hour sleep window."))
        
    if career_risk == "High" or career_risk == "Medium":
        plan.append(("Portfolio & Critical Skills", "Focus on building a portfolio that proves your independent thinking. Prepare for technical interviews by doing mock whiteboard sessions where AI is not available to assist you."))
        
    return plan

def generate_pdf_report(student_data, predictions, output_filename="ai_trap_assessment.pdf"):
    doc = SimpleDocTemplate(output_filename, pagesize=letter,
                            rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
    story = []
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=colors.HexColor('#6366F1'), # Purple
        alignment=1, # Centered
        spaceAfter=15
    )
    
    section_title_style = ParagraphStyle(
        'SectionTitle',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor('#0F172A'), # Slate 900
        spaceBefore=12,
        spaceAfter=8
    )
    
    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['BodyText'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#334155') # Slate 700
    )
    
    bold_body_style = ParagraphStyle(
        'BoldBodyCustom',
        parent=body_style,
        fontName='Helvetica-Bold'
    )
    
    header_style = ParagraphStyle(
        'TableHeader',
        parent=body_style,
        fontName='Helvetica-Bold',
        textColor=colors.white
    )

    # Title
    story.append(Paragraph("AI-Trap Assessment Report", title_style))
    story.append(Paragraph(f"Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M')}", ParagraphStyle('Sub', parent=body_style, alignment=1, spaceAfter=20)))
    
    # Student Profile Table
    story.append(Paragraph("1. Student Profile", section_title_style))
    profile_data = [
        [Paragraph("Student Name", bold_body_style), Paragraph(str(student_data.get('Name') or student_data.get('name') or 'Anonymous Student'), body_style),
         Paragraph("Age / Gender", bold_body_style), Paragraph(f"{student_data.get('Age', 'N/A')} / {student_data.get('Gender', 'N/A')}", body_style)],
        [Paragraph("Field of Study", bold_body_style), Paragraph(str(student_data.get('Field_of_Study', 'N/A')), body_style),
         Paragraph("GPA", bold_body_style), Paragraph(f"{student_data.get('Academic_Performance_GPA', 0.0):.2f} (Scale: {student_data.get('GPA_Scale') or (10.0 if student_data.get('Academic_Performance_GPA', 0.0) > 4.0 else 4.0):.1f})", body_style)],
        [Paragraph("Study Hours/Day", bold_body_style), Paragraph(f"{student_data.get('Study_Hours_Per_Day', 0.0)} hrs", body_style),
         Paragraph("Sleep Hours/Night", bold_body_style), Paragraph(f"{student_data.get('Sleep_Hours_Per_Night', 0)} hrs", body_style)],
        [Paragraph("AI Usage/Day", bold_body_style), Paragraph(f"{student_data.get('AI_Usage_Hours_Per_Day', 0.0)} hrs", body_style),
         Paragraph("AI Primary Purpose", bold_body_style), Paragraph(str(student_data.get('AI_Purpose', 'N/A')), body_style)]
    ]
    
    t_profile = Table(profile_data, colWidths=[120, 140, 120, 140])
    t_profile.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('PADDING', (0,0), (-1,-1), 6),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(t_profile)
    story.append(Spacer(1, 15))
    
    # ML Classifications Table
    story.append(Paragraph("2. ML Diagnostic Predictions", section_title_style))
    
    # Define colors based on risks
    usage_color = '#EF4444' if predictions['AI_Usage_Type'] == 'Dependent' else ('#22C55E' if predictions['AI_Usage_Type'] == 'Smart User' else '#3B82F6')
    burnout_color = '#EF4444' if predictions['Burnout_Risk_Level'] == 'High' else ('#F59E0B' if predictions['Burnout_Risk_Level'] == 'Medium' else '#22C55E')
    career_color = '#EF4444' if predictions['Career_Risk_Level'] == 'High' else ('#F59E0B' if predictions['Career_Risk_Level'] == 'Medium' else '#22C55E')

    prediction_data = [
        [Paragraph("Metric Assessed", header_style), Paragraph("Diagnostic Outcome", header_style), Paragraph("Risk Indication", header_style)],
        [Paragraph("AI Usage Type Classifier", bold_body_style), Paragraph(predictions['AI_Usage_Type'], bold_body_style), Paragraph(f"<font color='{usage_color}'><b>" + ("HIGH DEPENDENCY" if predictions['AI_Usage_Type'] == 'Dependent' else "OPTIMAL USAGE" if predictions['AI_Usage_Type'] == 'Smart User' else "UNDER-UTILIZATION") + "</b></font>", body_style)],
        [Paragraph("Burnout Risk Predictor", bold_body_style), Paragraph(predictions['Burnout_Risk_Level'], bold_body_style), Paragraph(f"<font color='{burnout_color}'><b>{predictions['Burnout_Risk_Level'].upper()} RISK</b></font>", body_style)],
        [Paragraph("Career Risk Predictor", bold_body_style), Paragraph(predictions['Career_Risk_Level'], bold_body_style), Paragraph(f"<font color='{career_color}'><b>{predictions['Career_Risk_Level'].upper()} RISK</b></font>", body_style)]
    ]
    
    t_predict = Table(prediction_data, colWidths=[180, 160, 180])
    t_predict.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#334155')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('PADDING', (0,0), (-1,-1), 8),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')])
    ]))
    story.append(t_predict)
    story.append(Spacer(1, 15))
    
    # Internal Scores
    story.append(Paragraph("3. Learning Habits & Stress Indicators", section_title_style))
    habit_data = [
        [Paragraph("Habit Metric", header_style), Paragraph("Value", header_style), Paragraph("Implication & Diagnostic Context", header_style)],
        [Paragraph("AI Dependency Score", bold_body_style), Paragraph(f"{student_data.get('AI_Dependency_Score', 0)} / 100", body_style), Paragraph("Measures overall reliance on AI for schoolwork & problem solving.", body_style)],
        [Paragraph("Task Complexity Delegated", bold_body_style), Paragraph(f"{student_data.get('Task_Complexity_Delegated', 0)} %", body_style), Paragraph("Percentage of hard critical thinking tasks outsourced to LLMs.", body_style)],
        [Paragraph("Self-Reported Learning Rate", bold_body_style), Paragraph(f"{student_data.get('Self_Reported_Learning_Rate', 0)} / 10", body_style), Paragraph("Perceived level of subject mastery and skill building.", body_style)],
        [Paragraph("Cognitive Effort Score", bold_body_style), Paragraph(f"{student_data.get('Cognitive_Effort_Score', 0)} / 10", body_style), Paragraph("Level of active thinking and mental processing when completing assignments.", body_style)],
        [Paragraph("Burnout Symptom Frequency", bold_body_style), Paragraph(str(student_data.get('Burnout_Symptom_Frequency', 'N/A')), body_style), Paragraph("Self-reported frequency of exhaustion and stress.", body_style)]
    ]
    t_habit = Table(habit_data, colWidths=[180, 80, 260])
    t_habit.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#475569')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('PADDING', (0,0), (-1,-1), 6),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')])
    ]))
    story.append(t_habit)
    story.append(Spacer(1, 15))
    
    # Personalized 30-day Recovery Plan
    story.append(Paragraph("4. Personalized 30-Day Recovery Plan", section_title_style))
    recovery_items = get_personalized_recovery_plan(predictions['AI_Usage_Type'], predictions['Burnout_Risk_Level'], predictions['Career_Risk_Level'])
    
    recovery_data = []
    for title, desc in recovery_items:
        recovery_data.append([
            Paragraph(f"<b>{title}</b>", bold_body_style),
            Paragraph(desc, body_style)
        ])
        
    t_recovery = Table(recovery_data, colWidths=[140, 380])
    t_recovery.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F0FDF4')), # Light green accent
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#BBF7D0')),
        ('PADDING', (0,0), (-1,-1), 8),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    story.append(t_recovery)
    
    # Footnote
    story.append(Spacer(1, 20))
    story.append(Paragraph("<i>Note: This is an AI-assisted diagnostic evaluation generated by the AI-Trap system. Designed to optimize learning workflows, cognitive health, and long-term career capabilities.</i>", ParagraphStyle('Foot', parent=body_style, fontName='Helvetica-Oblique', fontSize=8, alignment=1, textColor=colors.HexColor('#64748B'))))
    
    doc.build(story)
    return output_filename


def cleanup_old_reports():
    """
    Cleans up old generated report PDFs to keep the server directory clean.
    """
    try:
        for filename in os.listdir("."):
            if filename.startswith("report_") and filename.endswith(".pdf"):
                try:
                    os.remove(filename)
                except Exception:
                    pass
    except Exception as e:
        print(f"Error during report cleanup: {e}")
