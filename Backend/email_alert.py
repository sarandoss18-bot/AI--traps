import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
import os
from datetime import datetime
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

SENT_EMAILS_DIR = "sent_emails"
os.makedirs(SENT_EMAILS_DIR, exist_ok=True)

def send_email_alert(name, email, dep_type, burnout, career_risk, pdf_path=None, dependency_score=None, study_hours=None, ai_hours=None, sleep_hours=None):
    if email:
        email = email.strip()
        if email.lower().endswith("@gamil.com"):
            email = email[:-10] + "@gmail.com"

    sender = os.environ.get("SMTP_SENDER", "your@gmail.com")
    user = os.environ.get("SMTP_USER", sender)
    password = os.environ.get("SMTP_PASSWORD", "your_app_password")
    smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com")
    smtp_port_raw = os.environ.get("SMTP_PORT", "587")
    try:
        smtp_port = int(smtp_port_raw) if smtp_port_raw else 587
    except ValueError:
        smtp_port = 587

    msg = MIMEMultipart('mixed')
    msg['Subject'] = "⚠️ Your AI Dependency & Burnout Diagnostic Report"
    msg['From']    = sender
    msg['To']      = email

    # Parse inputs and determine formatting/colors
    dep_score_val = f"{dependency_score}%" if dependency_score is not None else "Not Assessed"
    
    # Colors matching risk levels
    if str(burnout).lower() == 'high':
        burnout_color = '#fef2f2'
        burnout_text_color = '#991b1b'
        burnout_title_color = '#dc2626'
    elif str(burnout).lower() == 'medium':
        burnout_color = '#fffbeb'
        burnout_text_color = '#92400e'
        burnout_title_color = '#d97706'
    else:
        burnout_color = '#f0fdf4'
        burnout_text_color = '#166534'
        burnout_title_color = '#16a34a'
        
    try:
        dep_score_num = float(dependency_score) if dependency_score is not None else 0.0
    except ValueError:
        dep_score_num = 0.0

    if dep_score_num >= 70:
        dep_score_bg = '#fef2f2'
        dep_score_text_color = '#991b1b'
        dep_score_title_color = '#dc2626'
    elif dep_score_num >= 40:
        dep_score_bg = '#fffbeb'
        dep_score_text_color = '#92400e'
        dep_score_title_color = '#d97706'
    else:
        dep_score_bg = '#f0fdf4'
        dep_score_text_color = '#166534'
        dep_score_title_color = '#16a34a'

    try:
        career_risk_num = float(career_risk) if career_risk is not None else 0.0
    except ValueError:
        career_risk_num = 0.0

    if career_risk_num >= 70:
        career_color = '#fef2f2'
        career_text_color = '#991b1b'
        career_title_color = '#dc2626'
    elif career_risk_num >= 35:
        career_color = '#fffbeb'
        career_text_color = '#92400e'
        career_title_color = '#d97706'
    else:
        career_color = '#f0fdf4'
        career_text_color = '#166534'
        career_title_color = '#16a34a'

    # Dynamic relief recommendations
    relief_items = []
    
    if dep_score_num >= 70 or str(dep_type).lower() == 'dependent':
        relief_items.append("<strong>Cognitive Independence:</strong> Dedicate the first 2 hours of your daily study completely offline. Try solving logic problems on paper first.")
        relief_items.append("<strong>Constraint-Based Coding:</strong> Disable AI autocomplete extensions (like Copilot) for at least one coding session per day to build muscle memory.")
    else:
        relief_items.append("<strong>Healthy Balance:</strong> Continue utilizing AI tools for explanation and debugging rather than direct code generation.")
        
    if str(burnout).lower() == 'high':
        relief_items.append("<strong>Active Decompression:</strong> Incorporate the Pomodoro technique (25 mins study, 5 mins break) to avoid cognitive fatigue.")
        relief_items.append("<strong>Reclaim Rest:</strong> Target a minimum of 7-8 hours of sleep. Avoid looking at screens for 30 minutes before bedtime.")
    elif str(burnout).lower() == 'medium':
        relief_items.append("<strong>Mindful Breaks:</strong> Take a 10-minute walk or screen-free break after every 1 hour of continuous screen time.")
    else:
        relief_items.append("<strong>Sustainable Pacing:</strong> Maintain your current work-rest cycle to prevent future fatigue.")

    try:
        sleep_hours_num = float(sleep_hours) if sleep_hours is not None else 8.0
    except ValueError:
        sleep_hours_num = 8.0

    if sleep_hours_num < 6:
        relief_items.append("<strong>Sleep Optimization:</strong> Your sleep is below the healthy threshold (< 6 hours). Prioritize consistent sleep times to improve memory consolidation.")
        
    try:
        ai_hours_num = float(ai_hours) if ai_hours is not None else 0.0
        study_hours_num = float(study_hours) if study_hours is not None else 4.0
    except ValueError:
        ai_hours_num = 0.0
        study_hours_num = 4.0

    if ai_hours_num > study_hours_num:
        relief_items.append("<strong>Active Study Adjustment:</strong> Increase independent self-study hours. The time spent practicing on your own should always exceed your AI usage time.")

    relief_items_html = "".join([f"<li style='margin-bottom: 10px;'>{item}</li>" for item in relief_items])

    html = f"""
    <html>
    <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; color: #1e293b; padding: 20px; line-height: 1.6;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 12px; border: 1px solid #e2e8f0;">
            
            <div style="text-align: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 20px; margin-bottom: 25px;">
                <h2 style="color: #1e3a8a; margin: 0; font-size: 24px; font-weight: 700;">⚠️ AI-Trap Diagnostic Report</h2>
                <p style="color: #64748b; font-size: 14px; margin: 5px 0 0 0;">Comprehensive AI Dependency & Burnout Analysis</p>
            </div>
            
            <p>Hi <strong style="color: #1e3a8a;">{name}</strong>,</p>
            <p>Thank you for completing the AI-Trap Student Assessment. Your analysis is complete. Below is your detailed metric breakdown and personalized relief guidelines.</p>
            
            <div style="margin: 25px 0;">
                <h3 style="color: #0f172a; font-size: 16px; margin-bottom: 15px; border-left: 4px solid #3b82f6; padding-left: 10px;">Diagnostic Metrics</h3>
                
                <table cellpadding="0" cellspacing="10" border="0" width="100%">
                    <tr>
                        <td width="50%" style="background-color: #f1f5f9; padding: 15px; border-radius: 8px; text-align: center;">
                            <span style="font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase;">AI Usage Type</span>
                            <div style="font-size: 18px; color: #1e3a8a; font-weight: 700; margin-top: 5px;">{dep_type}</div>
                        </td>
                        <td width="50%" style="background-color: {burnout_color}; padding: 15px; border-radius: 8px; text-align: center;">
                            <span style="font-size: 12px; color: {burnout_text_color}; font-weight: 600; text-transform: uppercase;">Burnout Risk</span>
                            <div style="font-size: 18px; color: {burnout_title_color}; font-weight: 700; margin-top: 5px;">{burnout}</div>
                        </td>
                    </tr>
                    <tr>
                        <td width="50%" style="background-color: {dep_score_bg}; padding: 15px; border-radius: 8px; text-align: center;">
                            <span style="font-size: 12px; color: {dep_score_text_color}; font-weight: 600; text-transform: uppercase;">AI Dependency Rate</span>
                            <div style="font-size: 18px; color: {dep_score_title_color}; font-weight: 700; margin-top: 5px;">{dep_score_val}</div>
                        </td>
                        <td width="50%" style="background-color: {career_color}; padding: 15px; border-radius: 8px; text-align: center;">
                            <span style="font-size: 12px; color: {career_text_color}; font-weight: 600; text-transform: uppercase;">Career Threat Risk</span>
                            <div style="font-size: 18px; color: {career_title_color}; font-weight: 700; margin-top: 5px;">{career_risk}%</div>
                        </td>
                    </tr>
                </table>
            </div>
            
            <div style="margin-top: 30px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px;">
                <h3 style="color: #0f172a; margin-top: 0; font-size: 16px; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px;">🛡️ Personalized Relief & Recovery System</h3>
                <ul style="padding-left: 20px; color: #334155; font-size: 14px; line-height: 1.7;">
                    {relief_items_html}
                </ul>
            </div>
            
            <div style="margin-top: 25px;">
                <h3 style="color: #0f172a; font-size: 16px;">📅 Standard 30-Day Recovery Timeline</h3>
                <table width="100%" cellpadding="8" style="border-collapse: collapse; font-size: 14px; color: #334155;">
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td width="25%" style="font-weight: 700; color: #1e3a8a; padding: 10px 0;">Week 1</td>
                        <td style="padding: 10px 0;"><strong>Reduce AI:</strong> Limit AI assistance to a maximum of 2 hours per day.</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="font-weight: 700; color: #1e3a8a; padding: 10px 0;">Week 2</td>
                        <td style="padding: 10px 0;"><strong>Self-Study:</strong> Dedicate 1 hour daily to core self-study without any devices.</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="font-weight: 700; color: #1e3a8a; padding: 10px 0;">Week 3</td>
                        <td style="padding: 10px 0;"><strong>Pure Practice:</strong> Code logic problems completely from scratch without autocomplete/AI.</td>
                    </tr>
                    <tr>
                        <td style="font-weight: 700; color: #1e3a8a; padding: 10px 0;">Week 4</td>
                        <td style="padding: 10px 0;"><strong>Assessment:</strong> Complete a practice test entirely independently to test retention.</td>
                    </tr>
                </table>
            </div>

            <p style="margin-top: 35px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 20px;">
                Best regards,<br>
                <strong>AI-Trap Diagnostic System</strong><br>
                <span style="font-size: 10px; color: #94a3b8;">This is an automated report. Please consult a counselor for personalized career guidance.</span>
            </p>
        </div>
    </body>
    </html>
    """

    msg.attach(MIMEText(html, 'html'))

    # Attach PDF if available
    if pdf_path and os.path.exists(pdf_path):
        try:
            with open(pdf_path, 'rb') as f:
                part = MIMEApplication(f.read(), Name=os.path.basename(pdf_path))
            part['Content-Disposition'] = f'attachment; filename="{os.path.basename(pdf_path)}"'
            msg.attach(part)
        except Exception as e:
            print(f"[ERROR] Failed to attach PDF to email: {e}")

    # Check if SMTP configuration is live or dummy
    is_dummy = sender == "your@gmail.com" or password == "your_app_password" or not os.environ.get("SMTP_SENDER")

    if not is_dummy:
        try:
            server = smtplib.SMTP(smtp_host, smtp_port)
            server.starttls()
            server.login(user, password)
            server.sendmail(sender, email, msg.as_string())
            server.quit()
            print(f"[INFO] Email sent to {email}")
            return {"status": "success", "mode": "live", "message": "Email sent successfully via SMTP"}
        except Exception as e:
            print(f"[ERROR] Email SMTP error: {e}")
            return {"status": "error", "message": f"SMTP Error: {str(e)}"}
    
    # Sandbox fallback
    try:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        safe_email = email.replace('@', '_at_').replace('.', '_')
        sandbox_file = os.path.join(SENT_EMAILS_DIR, f"{safe_email}_{timestamp}.html")
        with open(sandbox_file, "w", encoding="utf-8") as f:
            f.write(html)
        print(f"[INFO] Saved to local email sandbox: {sandbox_file}")
        return {
            "status": "success", 
            "mode": "sandbox", 
            "filepath": sandbox_file,
            "content": html,
            "message": "Saved to local email sandbox (No SMTP configured)"
        }
    except Exception as e:
        print(f"[ERROR] Failed to write to email sandbox: {e}")
        return {"status": "error", "message": str(e)}
