"""
ContactMessage model — stores every contact form submission.
Tracks auto-delivery status for email and Telegram.
"""
from django.db import models


class ContactMessage(models.Model):
    STATUS_CHOICES = [
        ('new',     'New'),
        ('read',    'Read'),
        ('replied', 'Replied'),
    ]

    name       = models.CharField(max_length=200)
    email      = models.EmailField()
    phone      = models.CharField(max_length=30, blank=True)
    subject    = models.CharField(max_length=300)
    message    = models.TextField()
    status     = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new')
    read_at    = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    # Auto-delivery tracking
    email_sent     = models.BooleanField(default=False)
    email_error    = models.CharField(max_length=500, blank=True)
    telegram_sent  = models.BooleanField(default=False)
    telegram_error = models.CharField(max_length=500, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.name} — {self.subject} ({self.status})'
