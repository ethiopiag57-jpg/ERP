"""
chat/models.py
==============
"""
from django.db import models
import uuid


class ChatSession(models.Model):
    session_id   = models.CharField(max_length=64, unique=True, db_index=True)
    guest_name   = models.CharField(max_length=128, default='Guest')
    guest_email  = models.EmailField(blank=True, default='')
    started_at   = models.DateTimeField(auto_now_add=True)
    is_open      = models.BooleanField(default=True)
    telegram_thread_message_id = models.BigIntegerField(null=True, blank=True)

    class Meta:
        ordering = ['-started_at']

    def __str__(self):
        return f"{self.guest_name} ({self.session_id[:8]})"


class ChatMessage(models.Model):
    FROM_CHOICES = [('guest', 'Guest'), ('staff', 'Staff'), ('bot', 'Bot')]

    id             = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session        = models.ForeignKey(ChatSession, on_delete=models.CASCADE, related_name='messages')
    from_type      = models.CharField(max_length=10, choices=FROM_CHOICES)
    sender_name    = models.CharField(max_length=128, default='')
    text           = models.TextField()
    timestamp      = models.DateTimeField(auto_now_add=True)
    is_read        = models.BooleanField(default=False)
    is_staff_reply = models.BooleanField(default=False)
    telegram_message_id = models.BigIntegerField(null=True, blank=True)
    # Flag: bot process reads this and forwards to Telegram, then clears it
    pending_telegram_forward = models.BooleanField(default=False, db_index=True)

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"[{self.from_type}] {self.text[:40]}"
