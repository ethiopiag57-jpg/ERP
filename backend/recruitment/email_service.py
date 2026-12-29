"""
Recruitment Email Notifications — Bloom Addis Hotel
Sends emails at each stage transition using the existing hotel email infrastructure.
All sends are non-blocking (threaded).
"""
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.utils.html import strip_tags
import threading
import logging

logger = logging.getLogger(__name__)

H_NAME  = 'Bloom Addis Hotel'
ACCENT  = '#a37d4c'
DARK    = '#0a0a0a'
LIGHT   = '#faf8f5'

HR_EMAIL = getattr(settings, 'DEFAULT_FROM_EMAIL', 'hr@bloomhotel.com')


# ── Shared helpers ─────────────────────────────────────────────────────────────

def _shell(title: str, body: str) -> str:
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<title>{title}</title>
<style>
  body{{background:{LIGHT};font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:{DARK};margin:0;padding:0}}
  .wrap{{max-width:560px;margin:28px auto;background:#fff;border-top:4px solid {ACCENT}}}
  .hdr{{background:{DARK};padding:28px 36px}}
  .hdr h1{{color:{ACCENT};font-size:18px;letter-spacing:4px;text-transform:uppercase;margin:0;font-weight:400}}
  .bdy{{padding:36px}}
  .bdy h2{{font-size:22px;font-weight:300;margin-bottom:6px}}
  .bdy p{{font-size:14px;line-height:1.7;color:#444;margin:10px 0}}
  .badge{{background:{ACCENT};color:#fff;padding:12px 24px;display:inline-block;
          font-size:12px;letter-spacing:2px;text-transform:uppercase;margin:16px 0;text-decoration:none}}
  .info-box{{background:{LIGHT};border-left:4px solid {ACCENT};padding:16px 20px;margin:16px 0}}
  .info-box p{{margin:4px 0;font-size:13px}}
  .footer{{padding:20px 36px;border-top:1px solid #f0ede8;font-size:11px;color:#aaa;text-align:center}}
</style></head><body>
<div class="wrap">
  <div class="hdr"><h1>{H_NAME}</h1></div>
  <div class="bdy">{body}</div>
  <div class="footer">{H_NAME} · Bole Road, Addis Ababa · hr@bloomhotel.com</div>
</div></body></html>"""


def _send(to: str, subject: str, html: str) -> None:
    """Fire-and-forget email send."""
    def _do():
        try:
            msg = EmailMultiAlternatives(
                subject=f'[{H_NAME}] {subject}',
                body=strip_tags(html),
                from_email=HR_EMAIL,
                to=[to],
            )
            msg.attach_alternative(html, 'text/html')
            msg.send(fail_silently=True)
        except Exception as exc:
            logger.warning('Recruitment email failed to %s: %s', to, exc)
    threading.Thread(target=_do, daemon=True).start()


# ── Stage-specific emails ──────────────────────────────────────────────────────

def send_application_ack(candidate_email: str, candidate_name: str, vacancy_title: str) -> None:
    """Stage 3 — acknowledge receipt within 60 seconds of application."""
    body = f"""
<h2>Thank you, {candidate_name}!</h2>
<p>We've received your application for <strong>{vacancy_title}</strong> at {H_NAME}.</p>
<div class="info-box">
  <p>✓ Application received successfully</p>
  <p>✓ Our HR team will review within <strong>48 hours</strong></p>
  <p>✓ You'll hear from us either way</p>
</div>
<p>We appreciate your interest in joining our team. If you have any questions, 
please reply to this email.</p>
"""
    _send(candidate_email, f'Application Received — {vacancy_title}', _shell('Application Received', body))


def send_shortlist_notification(candidate_email: str, candidate_name: str, vacancy_title: str) -> None:
    """Stage 4 — notify candidate they've been shortlisted."""
    body = f"""
<h2>Great news, {candidate_name}!</h2>
<p>We're pleased to inform you that your application for <strong>{vacancy_title}</strong> 
has been shortlisted.</p>
<p>Our HR team will be in touch shortly with next steps, including a technical assessment.</p>
<div class="info-box">
  <p>Please keep an eye on your inbox for the assessment invitation.</p>
</div>
"""
    _send(candidate_email, f'Shortlisted — {vacancy_title}', _shell('You\'ve Been Shortlisted', body))


def send_assessment_invitation(candidate_email: str, candidate_name: str,
                                vacancy_title: str, test_name: str, test_url: str) -> None:
    """Stage 5 — send assessment test link."""
    link_html = f'<a href="{test_url}" class="badge">Start Assessment</a>' if test_url else ''
    body = f"""
<h2>Assessment Invitation</h2>
<p>Dear {candidate_name},</p>
<p>As the next step in your application for <strong>{vacancy_title}</strong>, 
we'd like you to complete a <strong>{test_name or 'technical assessment'}</strong>.</p>
{link_html}
<div class="info-box">
  <p>Please complete the assessment at your earliest convenience.</p>
  <p>Contact us if you experience any technical difficulties.</p>
</div>
"""
    _send(candidate_email, f'Assessment Invitation — {vacancy_title}', _shell('Assessment Invitation', body))


def send_interview_invitation(candidate_email: str, candidate_name: str,
                               vacancy_title: str, scheduled_at: str, location: str) -> None:
    """Stage 5 — interview scheduled notification."""
    body = f"""
<h2>Interview Scheduled</h2>
<p>Dear {candidate_name},</p>
<p>We're pleased to invite you for a panel interview for the position of 
<strong>{vacancy_title}</strong>.</p>
<div class="info-box">
  <p><strong>Date & Time:</strong> {scheduled_at}</p>
  <p><strong>Location:</strong> {location}</p>
</div>
<p>Please arrive 10 minutes early. Bring a printed copy of your CV and any relevant certificates.</p>
<p>If you need to reschedule, please contact us at least 24 hours in advance.</p>
"""
    _send(candidate_email, f'Interview Invitation — {vacancy_title}', _shell('Interview Invitation', body))


def send_offer_letter(candidate_email: str, candidate_name: str,
                      vacancy_title: str, salary: str, start_date: str,
                      docusign_link: str = '') -> None:
    """Stage 7 — offer letter with DocuSign link."""
    sign_html = f'<a href="{docusign_link}" class="badge">Review & Sign Offer</a>' if docusign_link else ''
    body = f"""
<h2>Congratulations, {candidate_name}!</h2>
<p>We are delighted to offer you the position of <strong>{vacancy_title}</strong> 
at {H_NAME}.</p>
<div class="info-box">
  <p><strong>Position:</strong> {vacancy_title}</p>
  <p><strong>Salary:</strong> {salary} ETB / month</p>
  <p><strong>Start Date:</strong> {start_date}</p>
</div>
{sign_html}
<p>This offer expires in <strong>5 days</strong>. Please sign before the deadline to secure your position.</p>
<p>We look forward to welcoming you to the {H_NAME} family!</p>
"""
    _send(candidate_email, f'Job Offer — {vacancy_title}', _shell('Job Offer Letter', body))


def send_rejection_email(candidate_email: str, candidate_name: str, vacancy_title: str) -> None:
    """Stage 4/5 — rejection notification (no reason disclosed to candidate)."""
    body = f"""
<h2>Application Update</h2>
<p>Dear {candidate_name},</p>
<p>Thank you for your interest in the <strong>{vacancy_title}</strong> position at {H_NAME} 
and for the time you invested in the application process.</p>
<p>After careful consideration, we have decided to move forward with other candidates 
whose qualifications more closely match our current needs.</p>
<p>We encourage you to apply for future openings that match your skills and experience. 
We wish you the best in your job search.</p>
"""
    _send(candidate_email, f'Application Update — {vacancy_title}', _shell('Application Update', body))


def send_welcome_employee(employee_email: str, employee_name: str,
                           position: str, start_date: str, department: str) -> None:
    """Stage 8 — welcome email after conversion to employee."""
    body = f"""
<h2>Welcome to {H_NAME}, {employee_name}!</h2>
<p>We're thrilled to officially welcome you to the team.</p>
<div class="info-box">
  <p><strong>Position:</strong> {position}</p>
  <p><strong>Department:</strong> {department}</p>
  <p><strong>Start Date:</strong> {start_date}</p>
</div>
<p>Our IT team has been notified and will have your laptop and email account ready 
before your first day. You'll receive login credentials separately.</p>
<p>If you have any questions before Day 1, don't hesitate to reach out to HR.</p>
<p>See you soon!</p>
"""
    _send(employee_email, f'Welcome to {H_NAME}!', _shell('Welcome to the Team', body))


def send_sla_alert_to_hr(hr_email: str, candidate_name: str,
                          vacancy_title: str, stage: str, days: int) -> None:
    """SLA breach alert sent to HR Manager."""
    body = f"""
<h2>⚠ SLA Alert — Action Required</h2>
<p>The following candidate has been in the <strong>{stage.replace('_', ' ').title()}</strong> 
stage for <strong>{days} days</strong>, exceeding the 5-day SLA threshold.</p>
<div class="info-box">
  <p><strong>Candidate:</strong> {candidate_name}</p>
  <p><strong>Position:</strong> {vacancy_title}</p>
  <p><strong>Stage:</strong> {stage.replace('_', ' ').title()}</p>
  <p><strong>Days in stage:</strong> {days}</p>
</div>
<p>Please take action to move this application forward.</p>
"""
    _send(hr_email, f'SLA Alert: {candidate_name} — {stage}', _shell('SLA Breach Alert', body))


def send_offer_follow_up(hr_email: str, candidate_name: str,
                          vacancy_title: str, hours_since_viewed: int) -> None:
    """Trigger follow-up prompt to HR when offer viewed but unsigned > 24h."""
    body = f"""
<h2>Offer Follow-up Reminder</h2>
<p>The candidate below has <strong>viewed</strong> the offer letter but has not yet signed 
after <strong>{hours_since_viewed} hours</strong>.</p>
<div class="info-box">
  <p><strong>Candidate:</strong> {candidate_name}</p>
  <p><strong>Position:</strong> {vacancy_title}</p>
</div>
<p>We recommend reaching out directly to address any questions or concerns they may have.</p>
"""
    _send(hr_email, f'Offer Follow-up: {candidate_name}', _shell('Offer Follow-up Reminder', body))
