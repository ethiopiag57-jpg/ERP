"""
Admin Operations Models
Tracks exports, imports, and bulk operations
"""
from django.db import models
from django.conf import settings

# Import Telegram models
from .telegram_models import TelegramConfig, TelegramLog, WhatsAppConfig, WhatsAppLog


class ExportHistory(models.Model):
    """Track export operations"""
    EXPORT_TYPES = [
        ('bookings', 'Bookings'),
        ('guests', 'Guests'),
        ('revenue', 'Revenue'),
        ('occupancy', 'Occupancy'),
        ('staff', 'Staff'),
        ('restaurant', 'Restaurant'),
        ('audit', 'Audit Logs'),
        ('financial', 'Financial'),
    ]
    
    FORMAT_CHOICES = [
        ('excel', 'Excel'),
        ('csv', 'CSV'),
        ('pdf', 'PDF'),
        ('json', 'JSON'),
    ]
    
    export_type = models.CharField(max_length=50, choices=EXPORT_TYPES)
    format = models.CharField(max_length=10, choices=FORMAT_CHOICES)
    date_from = models.DateField(null=True, blank=True)
    date_to = models.DateField(null=True, blank=True)
    file_path = models.FileField(upload_to='exports/', null=True, blank=True)
    file_size = models.CharField(max_length=20, blank=True)
    record_count = models.IntegerField(default=0)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Export History'
    
    def __str__(self):
        return f"{self.export_type} - {self.format} - {self.created_at.date()}"


class ImportHistory(models.Model):
    """Track import operations"""
    IMPORT_TYPES = [
        ('bookings', 'Bookings'),
        ('guests', 'Guests'),
        ('rooms', 'Rooms'),
        ('staff', 'Staff'),
        ('menu', 'Menu Items'),
    ]
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]
    
    import_type = models.CharField(max_length=50, choices=IMPORT_TYPES)
    file_name = models.CharField(max_length=255)
    records_processed = models.IntegerField(default=0)
    records_imported = models.IntegerField(default=0)
    records_failed = models.IntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    error_log = models.JSONField(default=list, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Import History'
    
    def __str__(self):
        return f"{self.import_type} - {self.file_name} - {self.status}"


class BulkOperationLog(models.Model):
    """Track bulk operations"""
    OPERATION_TYPES = [
        ('update_status', 'Update Status'),
        ('send_email', 'Send Email'),
        ('export', 'Export'),
        ('cancel', 'Cancel'),
        ('delete', 'Delete'),
    ]
    
    ENTITY_TYPES = [
        ('bookings', 'Bookings'),
        ('guests', 'Guests'),
        ('rooms', 'Rooms'),
    ]
    
    operation_type = models.CharField(max_length=50, choices=OPERATION_TYPES)
    entity_type = models.CharField(max_length=50, choices=ENTITY_TYPES)
    entity_ids = models.JSONField(default=list)
    success_count = models.IntegerField(default=0)
    failed_count = models.IntegerField(default=0)
    details = models.JSONField(default=dict, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.operation_type} on {self.entity_type} - {self.created_at.date()}"


class NotificationTemplate(models.Model):
    """Email/SMS notification templates"""
    CHANNEL_CHOICES = [
        ('email', 'Email'),
        ('sms', 'SMS'),
        ('push', 'Push Notification'),
        ('in_app', 'In-App Alert'),
    ]
    
    TRIGGER_CHOICES = [
        ('booking_created', 'Booking Created'),
        ('booking_confirmed', 'Booking Confirmed'),
        ('check_in_reminder', 'Check-in Reminder'),
        ('payment_received', 'Payment Received'),
        ('booking_cancelled', 'Booking Cancelled'),
        ('low_inventory', 'Low Inventory'),
        ('feedback_request', 'Feedback Request'),
    ]
    
    template_id = models.CharField(max_length=100, unique=True)
    name = models.CharField(max_length=200)
    channel = models.CharField(max_length=50, choices=CHANNEL_CHOICES)
    trigger = models.CharField(max_length=100, choices=TRIGGER_CHOICES)
    subject = models.CharField(max_length=200, blank=True)
    body = models.TextField()
    enabled = models.BooleanField(default=True)
    recipients = models.CharField(max_length=100)  # guest, staff, management
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.name} ({self.channel})"


class NotificationChannel(models.Model):
    """Configuration for notification channels"""
    CHANNEL_CHOICES = [
        ('email', 'Email'),
        ('sms', 'SMS'),
        ('push', 'Push Notification'),
        ('in_app', 'In-App Alert'),
    ]
    
    channel_id = models.CharField(max_length=50, choices=CHANNEL_CHOICES, unique=True)
    name = models.CharField(max_length=100)
    enabled = models.BooleanField(default=False)
    config = models.JSONField(default=dict)  # SMTP settings, API keys, etc.
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.name} ({'Enabled' if self.enabled else 'Disabled'})"


class NotificationLog(models.Model):
    """Track sent notifications"""
    template = models.ForeignKey(NotificationTemplate, on_delete=models.SET_NULL, null=True)
    channel = models.CharField(max_length=50)
    recipient = models.CharField(max_length=255)
    subject = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=50)  # sent, failed, delivered, opened
    error_message = models.TextField(blank=True)
    sent_at = models.DateTimeField(auto_now_add=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    opened_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-sent_at']
    
    def __str__(self):
        return f"{self.channel} to {self.recipient} - {self.status}"


class StringConfiguration(models.Model):
    """Store all text/string configurations — singleton pattern for hotel-wide strings"""
    # Hotel Branding Strings
    hotel_description = models.TextField(
        default='Experience luxury and comfort at our five-star hotel. Nestled in the heart of Addis Ababa, we offer world-class amenities and exceptional service.',
        help_text='Hotel description for website and emails'
    )
    welcome_message = models.TextField(
        default='Welcome to Bloom Addis Hotel! We are delighted to have you stay with us.',
        help_text='Welcome message shown on check-in'
    )
    checkout_message = models.TextField(
        default='Thank you for staying with us! We hope you had a wonderful experience. Safe travels!',
        help_text='Message shown on checkout'
    )
    
    # Email Templates
    booking_confirmation_subject = models.CharField(
        max_length=200,
        default='Booking Confirmation - Bloom Addis Hotel',
        help_text='Email subject for booking confirmation'
    )
    booking_confirmation_body = models.TextField(
        default='Dear {guest_name},\n\nYour booking has been confirmed.\nRoom: {room_type}\nCheck-in: {check_in}\nCheck-out: {check_out}\n\nThank you!',
        help_text='Email body for booking. Use {guest_name}, {room_type}, {check_in}, {check_out}'
    )
    
    cancellation_email_subject = models.CharField(
        max_length=200,
        default='Booking Cancelled - Bloom Addis Hotel',
        help_text='Email subject for cancellation'
    )
    cancellation_email_body = models.TextField(
        default='Dear {guest_name},\n\nYour booking has been cancelled.\nRefund: {refund_amount}\n\nThank you!',
        help_text='Email body for cancellation'
    )
    
    check_in_email_subject = models.CharField(
        max_length=200,
        default='Welcome! Your Check-in Information',
        help_text='Email subject for check-in reminder'
    )
    check_in_email_body = models.TextField(
        default='Dear {guest_name},\n\nYour check-in is today!\nRoom: {room_number}\nTime: {check_in_time}\n\nWe look forward to seeing you!',
        help_text='Email body for check-in reminder'
    )
    
    payment_receipt_subject = models.CharField(
        max_length=200,
        default='Payment Receipt - Bloom Addis Hotel',
        help_text='Email subject for payment receipt'
    )
    payment_receipt_body = models.TextField(
        default='Dear {guest_name},\n\nThank you for your payment!\nAmount: {amount}\nDate: {date}\n\nYour booking is secured.',
        help_text='Email body for payment receipt'
    )
    
    # SMS Templates
    booking_confirmation_sms = models.CharField(
        max_length=160,
        default='Hi! Your booking is confirmed. Ref: {booking_id}. Check-in: {check_in}. Bloom Addis Hotel',
        help_text='SMS for booking (max 160 chars)'
    )
    check_in_reminder_sms = models.CharField(
        max_length=160,
        default='Welcome! Your room {room_number} is ready. Check-in from {check_in_time}. Bloom Addis Hotel',
        help_text='SMS check-in reminder'
    )
    checkout_reminder_sms = models.CharField(
        max_length=160,
        default='Checkout time is {checkout_time}. Thank you for staying! Bloom Addis Hotel',
        help_text='SMS checkout reminder'
    )
    
    # Push Notification Templates
    booking_push_title = models.CharField(
        max_length=100,
        default='Booking Confirmed!',
        help_text='Push title for booking'
    )
    booking_push_body = models.CharField(
        max_length=240,
        default='You will arrive on {check_in}. Have a great stay at Bloom Addis Hotel!',
        help_text='Push body for booking'
    )
    
    # Support & Help Strings
    support_phone = models.CharField(
        max_length=20,
        default='+251 11 551 7777',
        help_text='Support phone number'
    )
    support_email = models.EmailField(
        default='support@addisbloomhotel.com',
        help_text='Support email address'
    )
    support_hours = models.CharField(
        max_length=100,
        default='24/7',
        help_text='Support availability hours'
    )
    faq_intro_text = models.TextField(
        default='Here are frequently asked questions. If you need more help, contact our support team.',
        help_text='Introductory text for FAQ section'
    )
    
    # Legal Strings
    terms_of_service = models.TextField(
        default='By booking with us, you agree to our terms and conditions. Please read carefully before proceeding.',
        help_text='Terms of service text'
    )
    privacy_policy = models.TextField(
        default='We respect your privacy. Your personal data will be used only for our services and will not be shared without consent.',
        help_text='Privacy policy text'
    )
    cancellation_policy = models.TextField(
        default='Free cancellation up to 48 hours before check-in. Late cancellations may be subject to charges.',
        help_text='Hotel cancellation policy'
    )
    
    # Error Messages
    error_booking_failed = models.CharField(
        max_length=200,
        default='Booking could not be completed. Please try again or contact support.',
        help_text='Booking error message'
    )
    error_payment_failed = models.CharField(
        max_length=200,
        default='Payment failed. Please verify your details and try again.',
        help_text='Payment error message'
    )
    error_room_unavailable = models.CharField(
        max_length=200,
        default='This room is no longer available. Please select another room.',
        help_text='Room unavailable message'
    )
    
    # Success Messages
    success_booking_created = models.CharField(
        max_length=200,
        default='Booking created successfully! Check your email for confirmation.',
        help_text='Success message after booking'
    )
    success_payment_processed = models.CharField(
        max_length=200,
        default='Payment processed successfully! Your booking is confirmed.',
        help_text='Success message after payment'
    )
    
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        verbose_name = 'String Configuration'
        verbose_name_plural = 'String Configurations'

    def __str__(self):
        return f'String Config (Updated: {self.updated_at.strftime("%Y-%m-%d")})'
