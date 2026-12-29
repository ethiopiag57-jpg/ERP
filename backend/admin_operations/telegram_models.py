"""
Telegram & WhatsApp Configuration Models
"""
from django.db import models
from django.conf import settings


class TelegramConfig(models.Model):
    """Telegram Bot Configuration - Singleton model"""
    
    bot_token = models.CharField(max_length=200, help_text="Telegram bot token from @BotFather")
    bot_username = models.CharField(max_length=100, blank=True)
    bot_enabled = models.BooleanField(default=False)
    auto_send_credentials = models.BooleanField(default=True, help_text="Auto-send credentials when creating accounts")
    welcome_message = models.TextField(default="Welcome to Bloom Addis Hotel Staff Portal!")
    credentials_template = models.TextField(
        default="🔐 Your Login Credentials\n\nUsername: {email}\nPassword: {password}\n\nPlease change your password after first login.\n\n🏨 Bloom Addis Hotel"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = "Telegram Configuration"
        verbose_name_plural = "Telegram Configuration"
    
    def __str__(self):
        return f"Telegram Bot Config (@{self.bot_username})"
    
    @classmethod
    def get_config(cls):
        """Get or create singleton config"""
        config, _ = cls.objects.get_or_create(pk=1)
        return config
    
    def save(self, *args, **kwargs):
        """Ensure only one config exists (singleton)"""
        self.pk = 1
        super().save(*args, **kwargs)
    
    def delete(self, *args, **kwargs):
        """Prevent deletion of singleton"""
        pass


class TelegramLog(models.Model):
    """Log of Telegram messages sent"""
    
    MESSAGE_TYPES = [
        ('credentials', 'Credentials'),
        ('welcome', 'Welcome'),
        ('notification', 'Notification'),
    ]
    
    employee = models.ForeignKey('hr.Employee', on_delete=models.CASCADE, related_name='telegram_logs')
    chat_id = models.CharField(max_length=50)
    message_type = models.CharField(max_length=20, choices=MESSAGE_TYPES, default='notification')
    message = models.TextField()
    sent_at = models.DateTimeField(auto_now_add=True)
    success = models.BooleanField(default=True)
    error_message = models.TextField(blank=True)
    
    class Meta:
        ordering = ['-sent_at']
    
    def __str__(self):
        return f"{self.employee.name} - {self.message_type} - {self.sent_at.strftime('%Y-%m-%d %H:%M')}"


class WhatsAppConfig(models.Model):
    """WhatsApp Business API Configuration - Singleton model"""
    
    business_account_id = models.CharField(max_length=200, blank=True, help_text="WhatsApp Business Account ID")
    phone_number_id = models.CharField(max_length=200, blank=True, help_text="WhatsApp Business Phone Number ID")
    access_token = models.CharField(max_length=500, blank=True, help_text="Meta WhatsApp API access token")
    phone_number = models.CharField(max_length=20, blank=True, help_text="Verified WhatsApp Business phone number (with country code)")
    enabled = models.BooleanField(default=False)
    auto_send_credentials = models.BooleanField(default=True, help_text="Auto-send credentials via WhatsApp")
    welcome_message = models.TextField(default="Welcome to Bloom Addis Hotel Staff Portal!")
    credentials_template = models.TextField(
        default="🔐 Your Login Credentials\n\nUsername: {email}\nPassword: {password}\n\nPlease change your password after first login.\n\n🏨 Bloom Addis Hotel"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = "WhatsApp Configuration"
        verbose_name_plural = "WhatsApp Configuration"
    
    def __str__(self):
        return f"WhatsApp Config (+{self.phone_number})" if self.phone_number else "WhatsApp Config"
    
    @classmethod
    def get_config(cls):
        """Get or create singleton config"""
        config, _ = cls.objects.get_or_create(pk=1)
        return config
    
    def save(self, *args, **kwargs):
        """Ensure only one config exists (singleton)"""
        self.pk = 1
        super().save(*args, **kwargs)
    
    def delete(self, *args, **kwargs):
        """Prevent deletion of singleton"""
        pass


class WhatsAppLog(models.Model):
    """Log of WhatsApp messages sent"""
    
    MESSAGE_TYPES = [
        ('credentials', 'Credentials'),
        ('welcome', 'Welcome'),
        ('notification', 'Notification'),
    ]
    
    employee = models.ForeignKey('hr.Employee', on_delete=models.CASCADE, related_name='whatsapp_logs')
    phone_number = models.CharField(max_length=20)
    message_type = models.CharField(max_length=20, choices=MESSAGE_TYPES, default='notification')
    message = models.TextField()
    sent_at = models.DateTimeField(auto_now_add=True)
    success = models.BooleanField(default=True)
    error_message = models.TextField(blank=True)
    whatsapp_message_id = models.CharField(max_length=100, blank=True)
    
    class Meta:
        ordering = ['-sent_at']
    
    def __str__(self):
        return f"{self.employee.name} - {self.message_type} - {self.sent_at.strftime('%Y-%m-%d %H:%M')}"
