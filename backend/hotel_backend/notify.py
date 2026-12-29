"""
hotel_backend/notify.py
=======================
Central notification hub for Bloom Addis Hotel.

All event notifications flow through here:
  - booking.created / confirmed / cancelled / checked_in / checked_out
  - contact.new
  - review.new
  - low_inventory
  - custom

Each event fires Email + Telegram simultaneously (in background threads).
Configure quiet hours in settings:
  NOTIFY_QUIET_HOURS_START = 22   # 10 PM
  NOTIFY_QUIET_HOURS_END   = 7    # 7 AM
  NOTIFY_QUIET_MODE        = True  # respect quiet hours
"""

import threading
import logging
from datetime import datetime
from django.conf import settings

logger = logging.getLogger(__name__)


# ── Internal helper: send Telegram to admin ───────────────────────────────────

def _get_bot_token() -> str:
    try:
        from admin_operations.telegram_models import TelegramConfig
        cfg = TelegramConfig.get_config()
        if cfg.bot_enabled and cfg.bot_token:
            return cfg.bot_token
    except Exception:
        pass
    return getattr(settings, 'TELEGRAM_BOT_TOKEN', '')


def _get_admin_chat_id() -> str:
    return (
        getattr(settings, 'HOTEL_STAFF_TELEGRAM_CHAT_ID', None)
        or getattr(settings, 'TELEGRAM_ADMIN_CHAT_ID', None)
        or getattr(settings, 'TELEGRAM_CHAT_ID', None)
        or ''
    )


def _is_quiet_time() -> bool:
    """Return True if current hour is within quiet hours."""
    if not getattr(settings, 'NOTIFY_QUIET_MODE', False):
        return False
    now   = datetime.now()
    start = getattr(settings, 'NOTIFY_QUIET_HOURS_START', 22)
    end   = getattr(settings, 'NOTIFY_QUIET_HOURS_END',   7)
    h = now.hour
    if start > end:
        return h >= start or h < end
    return start <= h < end


def _telegram(text: str, urgent: bool = False) -> bool:
    """Send a message to the admin Telegram chat. Non-blocking."""
    if _is_quiet_time() and not urgent:
        logger.info('[NOTIFY] Telegram suppressed (quiet hours): %s', text[:60])
        return False
    token   = _get_bot_token()
    chat_id = _get_admin_chat_id()
    if not token or not chat_id:
        logger.warning('[NOTIFY] Telegram not configured (token or chat_id missing)')
        return False
    try:
        from admin_operations.telegram_bot import TelegramBot
        result = TelegramBot(token).send_message(str(chat_id), text)
        ok = result.get('success', False)
        if ok:
            logger.info('[NOTIFY] Telegram sent: %s', text[:60])
        else:
            logger.warning('[NOTIFY] Telegram failed: %s', result.get('error'))
        return ok
    except Exception as exc:
        logger.error('[NOTIFY] Telegram exception: %s', exc)
        return False


def _email_staff(subject: str, html_body: str) -> bool:
    """Send a plain notification email to staff. Non-blocking."""
    if _is_quiet_time():
        logger.info('[NOTIFY] Email suppressed (quiet hours): %s', subject)
        return False
    try:
        from django.core.mail import EmailMultiAlternatives
        from django.utils.html import strip_tags
        staff_email = getattr(settings, 'HOTEL_STAFF_EMAIL', '')
        if not staff_email:
            return False
        msg = EmailMultiAlternatives(
            subject=subject,
            body=strip_tags(html_body),
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', staff_email),
            to=[staff_email],
        )
        msg.attach_alternative(html_body, 'text/html')
        msg.send(fail_silently=False)
        logger.info('[NOTIFY] Email sent: %s', subject)
        return True
    except Exception as exc:
        logger.error('[NOTIFY] Email failed: %s', exc)
        return False


def _fire(telegram_text: str, email_subject: str, email_html: str,
          urgent: bool = False, event_type: str = 'custom', title: str = ''):
    """Fire Telegram + Email simultaneously in daemon threads, log result."""
    suppressed = _is_quiet_time() and not urgent

    def _run():
        tg_ok = tg_err = em_ok = em_err = False, '', False, ''
        if suppressed:
            logger.info('[NOTIFY] Suppressed (quiet hours): %s', title)
        else:
            tg_ok  = _telegram(telegram_text, urgent)
            em_ok  = _email_staff(email_subject, email_html)
            tg_err = '' if tg_ok else 'see logs'
            em_err = '' if em_ok else 'see logs'
        try:
            from bookings.notification_models import NotificationLog
            NotificationLog.objects.create(
                event_type    = event_type,
                title         = title or email_subject,
                body          = telegram_text,
                channel       = 'both',
                email_sent    = em_ok,
                email_error   = em_err,
                telegram_sent = tg_ok,
                telegram_error= tg_err,
                suppressed    = suppressed,
            )
        except Exception as exc:
            logger.error('[NOTIFY] Failed to log notification: %s', exc)

    threading.Thread(target=_run, daemon=True).start()


# ── Public notification functions ─────────────────────────────────────────────

def notify_new_booking(booking):
    """New booking received — alert staff."""
    t = (
        f"📅 <b>New Booking</b>\n\n"
        f"👤 {booking.guest_name}\n"
        f"🛏 {booking.room_name}\n"
        f"📆 {booking.check_in} → {booking.check_out}  ({booking.nights}n)\n"
        f"💰 ${booking.total_price}  |  {booking.payment_status.upper()}\n"
        f"🔑 {booking.confirmation_code}"
    )
    html = f"""
<p><b>📅 New Booking</b></p>
<table>
  <tr><td>Guest</td><td>{booking.guest_name}</td></tr>
  <tr><td>Room</td><td>{booking.room_name}</td></tr>
  <tr><td>Check-In</td><td>{booking.check_in}</td></tr>
  <tr><td>Check-Out</td><td>{booking.check_out}</td></tr>
  <tr><td>Total</td><td>${booking.total_price}</td></tr>
  <tr><td>Code</td><td>{booking.confirmation_code}</td></tr>
</table>
"""
    _fire(t, f"📅 New Booking — {booking.confirmation_code}", html,
          event_type='booking_new', title=f"New Booking — {booking.guest_name}")


def notify_booking_cancelled(booking):
    """Booking was cancelled — alert staff."""
    t = (
        f"❌ <b>Booking Cancelled</b>\n\n"
        f"👤 {booking.guest_name}\n"
        f"🛏 {booking.room_name}\n"
        f"📆 {booking.check_in} → {booking.check_out}\n"
        f"🔑 {booking.confirmation_code}"
    )
    html = f"<p><b>❌ Booking Cancelled: {booking.confirmation_code}</b><br>{booking.guest_name} — {booking.room_name}</p>"
    _fire(t, f"❌ Cancelled — {booking.confirmation_code}", html,
          event_type='booking_cancelled', title=f"Cancelled — {booking.guest_name}")


def notify_checkin(booking):
    """Guest checked in."""
    t = (
        f"✅ <b>Guest Checked In</b>\n\n"
        f"👤 {booking.guest_name}\n"
        f"🛏 {booking.room_name}\n"
        f"📆 Check-out: {booking.check_out}"
    )
    html = f"<p><b>✅ Check-In:</b> {booking.guest_name} — {booking.room_name}</p>"
    _fire(t, f"✅ Check-In: {booking.guest_name}", html,
          event_type='booking_checkin', title=f"Check-In: {booking.guest_name}")


def notify_checkout(booking):
    """Guest checked out."""
    t = (
        f"🚪 <b>Guest Checked Out</b>\n\n"
        f"👤 {booking.guest_name}\n"
        f"🛏 {booking.room_name}\n"
        f"🔑 {booking.confirmation_code}"
    )
    html = f"<p><b>🚪 Check-Out:</b> {booking.guest_name} — {booking.room_name}</p>"
    _fire(t, f"🚪 Check-Out: {booking.guest_name}", html,
          event_type='booking_checkout', title=f"Check-Out: {booking.guest_name}")


def notify_new_contact(msg):
    """New contact form submission."""
    t = (
        f"📬 <b>New Contact Message</b>\n\n"
        f"👤 {msg.name}\n"
        f"📧 {msg.email}\n"
        f"📞 {msg.phone or '—'}\n"
        f"📌 {msg.subject}\n\n"
        f"💬 {msg.message}\n\n"
        f"🕐 {msg.created_at.strftime('%d %b %Y %H:%M')}"
    )
    html = f"<p><b>📬 New Contact:</b> {msg.name} ({msg.email})<br><b>Subject:</b> {msg.subject}<br>{msg.message}</p>"
    _fire(t, f"📬 Contact: {msg.subject} — {msg.name}", html, urgent=True,
          event_type='contact_new', title=f"Contact: {msg.subject}")


def notify_new_review(review):
    """New guest review submitted (pending moderation)."""
    t = (
        f"⭐ <b>New Review</b>  {review.overall_rating}★\n\n"
        f"👤 {review.guest_name}\n"
        f"🛏 {review.room_name}\n"
        f"📝 {review.title}\n"
        f"💬 {review.body[:120]}..."
    )
    html = f"<p><b>⭐ New Review ({review.overall_rating}★):</b> {review.guest_name} — {review.room_name}<br>{review.title}</p>"
    _fire(t, f"⭐ New Review: {review.title}", html,
          event_type='review_new', title=f"Review: {review.title}")


def notify_low_inventory(room_type: str, available: int, threshold: int = 3):
    """Low room inventory warning."""
    t = (
        f"⚠️ <b>Low Inventory Warning</b>\n\n"
        f"🛏 {room_type}\n"
        f"📊 Only <b>{available}</b> rooms left (threshold: {threshold})"
    )
    html = f"<p><b>⚠️ Low Inventory:</b> {room_type} — only {available} rooms available.</p>"
    _fire(t, f"⚠️ Low Inventory: {room_type}", html, urgent=True,
          event_type='low_inventory', title=f"Low Inventory: {room_type}")


def notify_custom(title: str, body: str, urgent: bool = False):
    """Send a custom notification (e.g. system alerts, warnings)."""
    t = f"🔔 <b>{title}</b>\n\n{body}"
    html = f"<p><b>🔔 {title}</b><br>{body}</p>"
    _fire(t, f"🔔 {title}", html, urgent=urgent,
          event_type='custom', title=title)


# ── HR Notifications ──────────────────────────────────────────────────────────

def notify_hr_leave_approved(employee_name: str, leave_type: str,
                              start_date: str, end_date: str, days: int):
    """Leave request approved — notify manager via central hub."""
    t = (
        f"✅ <b>Leave Approved</b>\n\n"
        f"👤 {employee_name}\n"
        f"📋 {leave_type}\n"
        f"📆 {start_date} → {end_date}  ({days} days)"
    )
    html = f"<p><b>✅ Leave Approved:</b> {employee_name} — {leave_type} ({days} days)<br>{start_date} to {end_date}</p>"
    _fire(t, f"✅ Leave Approved: {employee_name}", html,
          event_type='hr_leave_approved', title=f"Leave Approved: {employee_name}")


def notify_hr_leave_rejected(employee_name: str, leave_type: str,
                               start_date: str, end_date: str, reason: str = ''):
    """Leave request rejected — notify manager."""
    t = (
        f"❌ <b>Leave Rejected</b>\n\n"
        f"👤 {employee_name}\n"
        f"📋 {leave_type}\n"
        f"📆 {start_date} → {end_date}\n"
        + (f"📝 {reason}" if reason else '')
    )
    html = f"<p><b>❌ Leave Rejected:</b> {employee_name} — {leave_type}<br>{start_date} to {end_date}</p>"
    _fire(t, f"❌ Leave Rejected: {employee_name}", html,
          event_type='hr_leave_rejected', title=f"Leave Rejected: {employee_name}")


def notify_hr_shift_assigned(employee_name: str, shift_name: str,
                               start_time: str, end_time: str,
                               start_date: str, end_date: str):
    """Shift assigned to employee."""
    t = (
        f"📋 <b>Shift Assignment</b>\n\n"
        f"👤 {employee_name}\n"
        f"🕐 {shift_name}  ({start_time} – {end_time})\n"
        f"📆 {start_date} → {end_date}"
    )
    html = f"<p><b>📋 Shift Assigned:</b> {employee_name} — {shift_name} ({start_time}-{end_time})<br>{start_date} to {end_date}</p>"
    _fire(t, f"📋 Shift: {employee_name} → {shift_name}", html,
          event_type='hr_shift', title=f"Shift Assigned: {employee_name}")


def notify_hr_payslip(employee_name: str, month: str, net_pay: str):
    """Payslip generated and ready."""
    t = (
        f"💰 <b>Payslip Ready</b>\n\n"
        f"👤 {employee_name}\n"
        f"📅 {month}\n"
        f"💵 Net Pay: {net_pay}"
    )
    html = f"<p><b>💰 Payslip:</b> {employee_name} — {month} — Net: {net_pay}</p>"
    _fire(t, f"💰 Payslip: {employee_name} ({month})", html,
          event_type='hr_payslip', title=f"Payslip: {employee_name} {month}")


def notify_hr_attendance(employee_name: str, event: str,
                          date: str, detail: str = ''):
    """Attendance event — late arrival, absence, etc."""
    t = (
        f"⏰ <b>Attendance Alert</b>\n\n"
        f"👤 {employee_name}\n"
        f"📅 {date}\n"
        f"⚠️ {event}"
        + (f"\n📝 {detail}" if detail else '')
    )
    html = f"<p><b>⏰ Attendance:</b> {employee_name} — {event} on {date}</p>"
    _fire(t, f"⏰ Attendance: {employee_name} — {event}", html,
          event_type='hr_attendance', title=f"Attendance: {employee_name}")


def notify_hr_recruitment(candidate_name: str, position: str, stage: str):
    """Recruitment stage update."""
    t = (
        f"👥 <b>Recruitment Update</b>\n\n"
        f"👤 {candidate_name}\n"
        f"💼 {position}\n"
        f"📊 Stage: {stage}"
    )
    html = f"<p><b>👥 Recruitment:</b> {candidate_name} — {position} — {stage}</p>"
    _fire(t, f"👥 Recruitment: {candidate_name} ({stage})", html,
          event_type='hr_recruitment', title=f"Recruitment: {candidate_name}")


def notify_hr_device(device_name: str, location: str,
                      event: str, detail: str = '', urgent: bool = False):
    """Fingerprint device event — offline, sync, error."""
    icon = '⚠️' if 'offline' in event.lower() or 'error' in event.lower() else '🖥️'
    t = (
        f"{icon} <b>Fingerprint Device</b>\n\n"
        f"📟 {device_name}\n"
        f"📍 {location}\n"
        f"🔔 {event}"
        + (f"\n📝 {detail}" if detail else '')
    )
    html = f"<p><b>{icon} Device {event}:</b> {device_name} @ {location}<br>{detail}</p>"
    _fire(t, f"{icon} Device: {device_name} — {event}", html, urgent=urgent,
          event_type='hr_device', title=f"Device: {device_name} — {event}")
