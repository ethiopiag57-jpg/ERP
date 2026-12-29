"""
Telegram Bot Integration for HR System
Sends notifications to employees via Telegram
"""

import requests
import logging
from django.conf import settings
from typing import Optional, List, Dict

logger = logging.getLogger(__name__)


class TelegramNotifier:
    """
    Telegram notification service for HR events
    """
    
    def __init__(self):
        self.bot_token = getattr(settings, 'TELEGRAM_BOT_TOKEN', None)
        self.api_url = f"https://api.telegram.org/bot{self.bot_token}"
        
    def send_message(self, chat_id: str, message: str, parse_mode: str = 'HTML') -> bool:
        """
        Send a message to a Telegram chat
        
        Args:
            chat_id: Telegram chat ID (employee's chat ID)
            message: Message text (supports HTML formatting)
            parse_mode: Message formatting (HTML or Markdown)
            
        Returns:
            bool: True if sent successfully
        """
        if not self.bot_token:
            logger.warning("Telegram bot token not configured")
            return False
            
        try:
            url = f"{self.api_url}/sendMessage"
            payload = {
                'chat_id': chat_id,
                'text': message,
                'parse_mode': parse_mode
            }
            
            response = requests.post(url, json=payload, timeout=10)
            response.raise_for_status()
            
            logger.info(f"Telegram message sent to {chat_id}")
            return True
            
        except requests.exceptions.RequestException as e:
            logger.error(f"Failed to send Telegram message: {e}")
            return False
    
    def notify_shift_assignment(self, employee, shift, start_date, end_date):
        """Notify employee about shift assignment"""
        if not employee.telegram_chat_id:
            return False
            
        message = f"""
🔔 <b>Shift Assignment Notification</b>

Hello {employee.name}! 👋

You have been assigned to a new shift:

📅 <b>Shift:</b> {shift.name}
⏰ <b>Time:</b> {shift.start_time} - {shift.end_time}
📆 <b>Period:</b> {start_date} to {end_date}
⏸️ <b>Break:</b> {shift.break_minutes} minutes

Please confirm your availability.
        """
        
        return self.send_message(employee.telegram_chat_id, message)
    
    def notify_attendance_reminder(self, employee, date):
        """Remind employee to mark attendance"""
        if not employee.telegram_chat_id:
            return False
            
        message = f"""
⏰ <b>Attendance Reminder</b>

Good morning {employee.name}! ☀️

Don't forget to check in for today: {date}

Your shift starts soon. Have a great day at work! 💼
        """
        
        return self.send_message(employee.telegram_chat_id, message)
    
    def notify_leave_approved(self, employee, leave_request):
        """Notify employee that leave was approved"""
        if not employee.telegram_chat_id:
            return False
            
        message = f"""
✅ <b>Leave Request Approved</b>

Hello {employee.name}! 🎉

Your leave request has been <b>APPROVED</b>:

📅 <b>Type:</b> {leave_request.leave_type.name}
📆 <b>From:</b> {leave_request.start_date}
📆 <b>To:</b> {leave_request.end_date}
📊 <b>Days:</b> {leave_request.days} days

Enjoy your time off! 🌴
        """
        
        return self.send_message(employee.telegram_chat_id, message)
    
    def notify_leave_rejected(self, employee, leave_request, reason):
        """Notify employee that leave was rejected"""
        if not employee.telegram_chat_id:
            return False
            
        message = f"""
❌ <b>Leave Request Rejected</b>

Hello {employee.name},

Unfortunately, your leave request has been rejected.

📅 <b>Type:</b> {leave_request.leave_type.name}
📆 <b>Period:</b> {leave_request.start_date} to {leave_request.end_date}
📊 <b>Days:</b> {leave_request.days} days

<b>Reason:</b> {reason}

Please contact HR for more information.
        """
        
        return self.send_message(employee.telegram_chat_id, message)
    
    def notify_payslip_generated(self, employee, payslip):
        """Notify employee that payslip is ready"""
        if not employee.telegram_chat_id:
            return False

        message = f"""
💰 <b>Payslip Available</b>

Hello {employee.name}! 📄

Your payslip for <b>{payslip.run.month}</b> is now available:

💵 <b>Net Pay:</b> {payslip.net_pay} ETB
⏰ <b>Working Days:</b> {payslip.working_days}
⚡ <b>Overtime:</b> {payslip.overtime_hours} hours

Login to view full details.
        """

        return self.send_message(employee.telegram_chat_id, message)
    
    def notify_late_arrival(self, employee, attendance, minutes_late):
        """Notify employee about late arrival"""
        if not employee.telegram_chat_id:
            return False
            
        message = f"""
⚠️ <b>Late Arrival Recorded</b>

Hello {employee.name},

Your check-in time was recorded as late today:

📅 <b>Date:</b> {attendance.date}
⏰ <b>Check-in:</b> {attendance.check_in}
⏱️ <b>Late by:</b> {minutes_late} minutes

Please try to arrive on time. Frequent late arrivals may affect your attendance record.
        """
        
        return self.send_message(employee.telegram_chat_id, message)
    
    def notify_overtime_approval_needed(self, manager, employee, hours):
        """Notify manager about overtime approval needed"""
        if not manager.telegram_chat_id:
            return False
            
        message = f"""
📋 <b>Overtime Approval Required</b>

Hello Manager,

<b>{employee.name}</b> has worked overtime:

⏰ <b>Hours:</b> {hours} hours
👤 <b>Employee ID:</b> {employee.employee_id}
🏢 <b>Department:</b> {employee.department.name}

Please review and approve in the system.
        """
        
        return self.send_message(manager.telegram_chat_id, message)
    
    def send_daily_summary(self, manager, stats: Dict):
        """Send daily attendance summary to manager"""
        if not manager.telegram_chat_id:
            return False
            
        message = f"""
📊 <b>Daily Attendance Summary</b>

Hello {manager.name}!

Today's attendance report:

✅ <b>Present:</b> {stats.get('present', 0)}
⏰ <b>Late:</b> {stats.get('late', 0)}
❌ <b>Absent:</b> {stats.get('absent', 0)}
🏖️ <b>On Leave:</b> {stats.get('on_leave', 0)}

Total employees: {stats.get('total', 0)}
        """
        
        return self.send_message(manager.telegram_chat_id, message)
    
    def send_weekly_report(self, employee, stats: Dict):
        """Send weekly summary to employee"""
        if not employee.telegram_chat_id:
            return False
            
        message = f"""
📈 <b>Your Weekly Summary</b>

Hello {employee.name}! 📊

Week ending {stats.get('week_end')}:

✅ <b>Days Present:</b> {stats.get('days_present', 0)}
⏰ <b>Late Arrivals:</b> {stats.get('late_count', 0)}
⚡ <b>Overtime:</b> {stats.get('overtime_hours', 0)} hours
💼 <b>Total Hours:</b> {stats.get('total_hours', 0)} hours

Keep up the good work! 💪
        """
        
        return self.send_message(employee.telegram_chat_id, message)


# Global instance
telegram_notifier = TelegramNotifier()


# Helper functions for easy use
def notify_shift_assignment(employee, shift, start_date, end_date):
    """Shortcut to notify shift assignment"""
    return telegram_notifier.notify_shift_assignment(employee, shift, start_date, end_date)


def notify_leave_approved(employee, leave_request):
    """Shortcut to notify leave approval"""
    return telegram_notifier.notify_leave_approved(employee, leave_request)


def notify_leave_rejected(employee, leave_request, reason):
    """Shortcut to notify leave rejection"""
    return telegram_notifier.notify_leave_rejected(employee, leave_request, reason)


def notify_payslip_generated(employee, payslip):
    """Shortcut to notify payslip availability"""
    return telegram_notifier.notify_payslip_generated(employee, payslip)


def notify_attendance_reminder(employee, date):
    """Shortcut to send attendance reminder"""
    return telegram_notifier.notify_attendance_reminder(employee, date)


def send_daily_summary(manager, stats):
    """Shortcut to send daily summary"""
    return telegram_notifier.send_daily_summary(manager, stats)
