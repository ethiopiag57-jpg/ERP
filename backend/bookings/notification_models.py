"""
NotificationLog — records every notification fired by the system.
Viewable in the Admin Notification Center.
"""
from django.db import models


class NotificationLog(models.Model):
    TYPE_CHOICES = [
        ('booking_new',       '📅 New Booking'),
        ('booking_cancelled', '❌ Booking Cancelled'),
        ('booking_checkin',   '✅ Check-In'),
        ('booking_checkout',  '🚪 Check-Out'),
        ('contact_new',       '📬 Contact Message'),
        ('review_new',        '⭐ New Review'),
        ('low_inventory',     '⚠️ Low Inventory'),
        ('hr_leave_approved', '✅ Leave Approved'),
        ('hr_leave_rejected', '❌ Leave Rejected'),
        ('hr_shift',          '📋 Shift Assigned'),
        ('hr_payslip',        '💰 Payslip Ready'),
        ('hr_attendance',     '⏰ Attendance Alert'),
        ('hr_recruitment',    '👥 Recruitment Update'),
        ('hr_device',         '🖥️ Fingerprint Device'),
        ('custom',            '🔔 Custom'),
    ]

    CHANNEL_CHOICES = [
        ('telegram', 'Telegram'),
        ('email',    'Email'),
        ('both',     'Email + Telegram'),
    ]

    event_type    = models.CharField(max_length=50,  choices=TYPE_CHOICES)
    title         = models.CharField(max_length=300)
    body          = models.TextField()
    channel       = models.CharField(max_length=20,  choices=CHANNEL_CHOICES, default='both')
    email_sent    = models.BooleanField(default=False)
    email_error   = models.CharField(max_length=500, blank=True)
    telegram_sent = models.BooleanField(default=False)
    telegram_error= models.CharField(max_length=500, blank=True)
    suppressed    = models.BooleanField(default=False,
                        help_text='True if quiet hours prevented sending')
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'[{self.event_type}] {self.title}'
