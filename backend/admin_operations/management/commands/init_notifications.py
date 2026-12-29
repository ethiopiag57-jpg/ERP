"""
Initialize default notification templates and channels
"""
from django.core.management.base import BaseCommand
from admin_operations.models import NotificationChannel, NotificationTemplate


class Command(BaseCommand):
    help = 'Initialize default notification channels and templates'

    def handle(self, *args, **options):
        self.stdout.write('Initializing notification channels...')
        
        # Create default channels
        channels = [
            {
                'channel_id': 'email',
                'name': 'Email Notifications',
                'enabled': True,
                'config': {
                    'smtp_host': 'smtp.gmail.com',
                    'smtp_port': 587,
                    'from_email': 'noreply@bloomaddis.com',
                }
            },
            {
                'channel_id': 'sms',
                'name': 'SMS Messages',
                'enabled': False,
                'config': {
                    'provider': 'twilio',
                    'api_key': '',
                }
            },
            {
                'channel_id': 'push',
                'name': 'Push Notifications',
                'enabled': False,
                'config': {}
            },
            {
                'channel_id': 'in_app',
                'name': 'In-App Alerts',
                'enabled': True,
                'config': {}
            },
        ]
        
        for channel_data in channels:
            channel, created = NotificationChannel.objects.get_or_create(
                channel_id=channel_data['channel_id'],
                defaults=channel_data
            )
            if created:
                self.stdout.write(self.style.SUCCESS(f'✓ Created channel: {channel.name}'))
            else:
                self.stdout.write(f'  Channel already exists: {channel.name}')
        
        self.stdout.write('\nInitializing notification templates...')
        
        # Create default templates
        templates = [
            {
                'template_id': 'booking-confirmation',
                'name': 'Booking Confirmation',
                'channel': 'email',
                'trigger': 'booking_created',
                'subject': 'Your booking at Bloom Addis Hotel is confirmed',
                'body': '''Dear {{guest_name}},

Thank you for choosing Bloom Addis Hotel!

Your booking has been confirmed with the following details:

Confirmation Code: {{confirmation_code}}
Room: {{room_name}}
Check-in: {{check_in}}
Check-out: {{check_out}}
Nights: {{nights}}
Total: ETB {{total_price}}

We look forward to welcoming you!

Best regards,
Bloom Addis Hotel Team
''',
                'enabled': True,
                'recipients': 'guest'
            },
            {
                'template_id': 'checkin-reminder',
                'name': 'Check-in Reminder',
                'channel': 'email',
                'trigger': 'check_in_reminder',
                'subject': 'Your stay begins tomorrow at Bloom Addis Hotel',
                'body': '''Dear {{guest_name}},

This is a friendly reminder that your stay at Bloom Addis Hotel begins tomorrow!

Booking Details:
Confirmation Code: {{confirmation_code}}
Check-in Date: {{check_in}}
Room: {{room_name}}

Check-in time: 2:00 PM
Check-out time: 12:00 PM

If you have any special requests, please don't hesitate to contact us.

Safe travels!
Bloom Addis Hotel Team
''',
                'enabled': True,
                'recipients': 'guest'
            },
            {
                'template_id': 'payment-received',
                'name': 'Payment Confirmation',
                'channel': 'email',
                'trigger': 'payment_received',
                'subject': 'Payment received for your booking',
                'body': '''Dear {{guest_name}},

We have received your payment for booking {{confirmation_code}}.

Amount Paid: ETB {{amount}}
Payment Method: {{payment_method}}
Transaction Date: {{payment_date}}

Your booking is now fully confirmed.

Thank you!
Bloom Addis Hotel Team
''',
                'enabled': True,
                'recipients': 'guest'
            },
            {
                'template_id': 'booking-cancelled',
                'name': 'Cancellation Notice',
                'channel': 'email',
                'trigger': 'booking_cancelled',
                'subject': 'Booking cancellation confirmation',
                'body': '''Dear {{guest_name}},

Your booking {{confirmation_code}} has been cancelled as requested.

Original Booking:
Room: {{room_name}}
Check-in: {{check_in}}
Check-out: {{check_out}}

{{refund_message}}

We hope to welcome you again in the future.

Best regards,
Bloom Addis Hotel Team
''',
                'enabled': True,
                'recipients': 'guest'
            },
            {
                'template_id': 'new-booking-alert',
                'name': 'New Booking Alert',
                'channel': 'email',
                'trigger': 'booking_created',
                'subject': 'New booking received - Action required',
                'body': '''New Booking Alert

A new booking has been received and requires your attention.

Booking Code: {{confirmation_code}}
Guest: {{guest_name}}
Email: {{guest_email}}
Phone: {{guest_phone}}
Room: {{room_name}}
Check-in: {{check_in}}
Check-out: {{check_out}}
Total: ETB {{total_price}}
Status: {{status}}

Please review and confirm the booking in the admin portal.
''',
                'enabled': True,
                'recipients': 'staff'
            },
            {
                'template_id': 'low-inventory',
                'name': 'Low Inventory Alert',
                'channel': 'email',
                'trigger': 'low_inventory',
                'subject': 'Low room availability alert',
                'body': '''Low Inventory Alert

Room availability is running low for the following dates:

{{low_inventory_details}}

Please review and take necessary action.

Management Team
''',
                'enabled': True,
                'recipients': 'management'
            },
            {
                'template_id': 'feedback-request',
                'name': 'Feedback Request',
                'channel': 'email',
                'trigger': 'booking_cancelled',
                'subject': 'How was your stay at Bloom Addis Hotel?',
                'body': '''Dear {{guest_name}},

Thank you for choosing Bloom Addis Hotel for your recent stay!

We would love to hear about your experience. Your feedback helps us improve our service.

Please take a moment to share your thoughts:
{{review_link}}

We hope to welcome you back soon!

Best regards,
Bloom Addis Hotel Team
''',
                'enabled': False,
                'recipients': 'guest'
            },
        ]
        
        for template_data in templates:
            template, created = NotificationTemplate.objects.get_or_create(
                template_id=template_data['template_id'],
                defaults=template_data
            )
            if created:
                self.stdout.write(self.style.SUCCESS(f'✓ Created template: {template.name}'))
            else:
                self.stdout.write(f'  Template already exists: {template.name}')
        
        self.stdout.write(self.style.SUCCESS('\n✓ Notification system initialized successfully!'))
