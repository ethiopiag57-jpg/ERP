from django.db import models
from django.contrib.auth import get_user_model
from django.conf import settings

User = get_user_model()


class SystemSettings(models.Model):
    """Store all general system settings"""
    CATEGORY_CHOICES = [
        ('general', 'General'),
        ('hours', 'Operating Hours'),
        ('policies', 'Policies'),
        ('access', 'Access'),
        ('email', 'Email Configuration'),
        ('payment', 'Payment Gateway'),
        ('security', 'Security'),
        ('notifications', 'Notifications'),
        ('branding', 'Branding'),
        ('integrations', 'Integrations'),
        ('backup', 'Backup & Maintenance'),
    ]
    
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    key = models.CharField(max_length=100)
    value = models.TextField()
    is_secret = models.BooleanField(default=False)
    description = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    
    class Meta:
        verbose_name_plural = "System Settings"
        ordering = ['category', 'key']
        unique_together = ['category', 'key']
    
    def __str__(self):
        return f"{self.category}: {self.key}"


class ConfigBackup(models.Model):
    """Store configuration backups"""
    name = models.CharField(max_length=255)
    backup_type = models.CharField(max_length=20, choices=[
        ('manual', 'Manual'),
        ('automatic', 'Automatic')
    ], default='manual')
    backup_data = models.JSONField()
    size_bytes = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    
    class Meta:
        ordering = ['-created_at']
        verbose_name = "Configuration Backup"
        verbose_name_plural = "Configuration Backups"
    
    def __str__(self):
        return f"{self.name} ({self.created_at.strftime('%Y-%m-%d %H:%M')})"


class HotelSettings(models.Model):
    """
    Singleton model storing all hotel-wide settings that are managed from
    the AdminSettings → General (and related) tabs on the frontend.
    """

    # ── General ───────────────────────────────────────────────────────────────
    hotel_name    = models.CharField(max_length=200, default='Bloom Addis Hotel')
    tagline       = models.CharField(max_length=300, default='Where Ethiopian Elegance Meets World-Class Comfort')
    description   = models.TextField(blank=True, default='Bloom Addis Hotel offers a luxurious retreat in the heart of Addis Ababa, blending Ethiopian elegance with world-class hospitality.')
    address       = models.CharField(max_length=500, default='Bole Road, Near Friendship Square, Addis Ababa, Ethiopia')
    city          = models.CharField(max_length=100, default='Addis Ababa')
    country       = models.CharField(max_length=100, default='Ethiopia')
    postal_code   = models.CharField(max_length=20, blank=True, default='')
    website       = models.URLField(blank=True, default='https://www.bloomaddishotel.com')
    phone         = models.CharField(max_length=50, default='+251 11 551 7777')
    phone2        = models.CharField(max_length=50, blank=True, default='')
    email         = models.EmailField(default='info@addisbloomhotel.com')
    events_email  = models.EmailField(default='events@addisbloomhotel.com')

    # ── Logo / Favicon (stored as relative media paths or external URLs) ─────
    logo_url      = models.CharField(max_length=500, blank=True, default='')
    logo_image    = models.ImageField(upload_to='hotel/logo/', null=True, blank=True)
    favicon_url   = models.CharField(max_length=500, blank=True, default='')
    favicon_image = models.ImageField(upload_to='hotel/favicon/', null=True, blank=True)

    # ── Social Media ──────────────────────────────────────────────────────────
    facebook_url  = models.URLField(blank=True, default='')
    instagram_url = models.URLField(blank=True, default='')
    twitter_url   = models.URLField(blank=True, default='')
    linkedin_url  = models.URLField(blank=True, default='')
    youtube_url   = models.URLField(blank=True, default='')
    tiktok_url    = models.URLField(blank=True, default='')

    # ── Finance ───────────────────────────────────────────────────────────────
    currency      = models.CharField(max_length=3, default='USD')
    tax_rate      = models.DecimalField(max_digits=5, decimal_places=2, default=15)

    # ── Hours ─────────────────────────────────────────────────────────────────
    check_in_from         = models.CharField(max_length=5,  default='15:00')
    check_in_to           = models.CharField(max_length=5,  default='23:00')
    check_out_by          = models.CharField(max_length=5,  default='12:00')
    late_checkout         = models.CharField(max_length=5,  default='14:00')
    restaurant_breakfast  = models.CharField(max_length=20, default='06:30 - 10:30')
    restaurant_lunch      = models.CharField(max_length=20, default='12:00 - 15:00')
    restaurant_dinner     = models.CharField(max_length=20, default='18:00 - 22:30')
    bar_hours             = models.CharField(max_length=20, default='11:00 - 01:00')
    pool_hours            = models.CharField(max_length=20, default='06:00 - 22:00')
    gym_hours             = models.CharField(max_length=20, default='05:30 - 22:30')
    spa_hours             = models.CharField(max_length=20, default='07:00 - 21:00')

    # ── Policies ──────────────────────────────────────────────────────────────
    cancel_policy = models.CharField(max_length=300, default='48 hours before check-in for full refund')
    min_stay      = models.PositiveSmallIntegerField(default=1)

    # ── Access / WiFi ─────────────────────────────────────────────────────────
    wifi         = models.CharField(max_length=100, default='AddisBloom_Free')
    wifi_pass    = models.CharField(max_length=100, default='welcome2024')

    # ── Security ─────────────────────────────────────────────────────────────
    max_login_attempts = models.PositiveSmallIntegerField(default=5)
    session_timeout    = models.PositiveIntegerField(default=60)  # minutes
    two_factor_auth    = models.BooleanField(default=False)
    ip_whitelist       = models.TextField(blank=True, default='')

    # ── Branding (colours, CSS) ───────────────────────────────────────────────
    primary_color   = models.CharField(max_length=20, default='#d4a574')
    secondary_color = models.CharField(max_length=20, default='#1a1a1a')
    custom_css      = models.TextField(blank=True, default='')

    # ── Integrations ─────────────────────────────────────────────────────────
    google_analytics_id = models.CharField(max_length=50, blank=True, default='')
    facebook_pixel_id   = models.CharField(max_length=50, blank=True, default='')
    google_maps_api_key = models.CharField(max_length=100, blank=True, default='')

    # ── Backup / Maintenance ─────────────────────────────────────────────────
    auto_backup_enabled  = models.BooleanField(default=True)
    backup_frequency     = models.CharField(max_length=20, default='daily')
    backup_retention     = models.PositiveIntegerField(default=30)  # days
    maintenance_mode     = models.BooleanField(default=False)
    maintenance_message  = models.CharField(max_length=500, default='System under maintenance. We will be back soon.')

    # ── Notifications ────────────────────────────────────────────────────────
    booking_email_notif  = models.BooleanField(default=True)
    check_in_email_notif = models.BooleanField(default=True)
    payment_email_notif  = models.BooleanField(default=True)
    booking_sms_notif    = models.BooleanField(default=False)
    check_in_sms_notif   = models.BooleanField(default=False)

    # ── Meta ─────────────────────────────────────────────────────────────────
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='hotel_settings_updates',
    )

    class Meta:
        verbose_name = 'Hotel Settings'
        verbose_name_plural = 'Hotel Settings'

    def __str__(self):
        return f'Hotel Settings — {self.hotel_name}'

    # ── Singleton helpers ────────────────────────────────────────────────────
    @classmethod
    def get_settings(cls):
        """Return the singleton row, creating it with defaults if absent."""
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        """Prevent accidental deletion of the singleton row."""
        pass


class SocialFeedConfig(models.Model):
    """
    Singleton — stores API credentials for fetching real social media posts.
    Only admins can write; the backend uses these to proxy feed requests.
    """
    # Instagram Graph API
    instagram_access_token  = models.TextField(blank=True, default='',
        help_text='Instagram Graph API long-lived access token')
    instagram_user_id       = models.CharField(max_length=50, blank=True, default='',
        help_text='Instagram Business/Creator account numeric ID')
    instagram_posts_limit   = models.PositiveSmallIntegerField(default=8,
        help_text='Number of recent posts to fetch')
    instagram_cache_minutes = models.PositiveIntegerField(default=30,
        help_text='How long to cache the fetched posts (minutes)')
    instagram_enabled       = models.BooleanField(default=False)

    # Cache fields — stored in DB to avoid repeated API calls
    _instagram_cache        = models.JSONField(default=list, blank=True)
    _instagram_cache_at     = models.DateTimeField(null=True, blank=True)

    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='social_feed_config_updates',
    )

    class Meta:
        verbose_name = 'Social Feed Config'
        verbose_name_plural = 'Social Feed Config'

    def __str__(self):
        return 'Social Feed Configuration'

    @classmethod
    def get_config(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        pass  # singleton — prevent deletion


class PressAward(models.Model):
    """
    Admin-managed awards and press mentions displayed in the PressAwards section.
    """
    TYPE_CHOICES = [
        ('award', 'Award'),
        ('press', 'Press Mention'),
    ]
    ICON_CHOICES = [
        ('FaAward',       'Award Trophy'),
        ('FaStar',        'Star'),
        ('FaRegNewspaper','Newspaper'),
        ('FaMedal',       'Medal'),
        ('FaCertificate', 'Certificate'),
    ]
    COLOR_CHOICES = [
        ('text-yellow-500',  'Gold'),
        ('text-accent',      'Accent'),
        ('text-blue-500',    'Blue'),
        ('text-green-500',   'Green'),
        ('text-emerald-500', 'Emerald'),
        ('text-red-400',     'Red'),
        ('text-purple-500',  'Purple'),
    ]

    item_type  = models.CharField(max_length=10, choices=TYPE_CHOICES, default='award')
    year       = models.CharField(max_length=10, blank=True, default='', help_text='e.g. 2024')
    title      = models.CharField(max_length=200)
    body       = models.CharField(max_length=300, help_text='Awarding body / publication name')
    quote      = models.TextField(blank=True, default='', help_text='Press quote (for press type)')
    icon       = models.CharField(max_length=30, choices=ICON_CHOICES, default='FaAward')
    color      = models.CharField(max_length=30, choices=COLOR_CHOICES, default='text-yellow-500')
    is_active  = models.BooleanField(default=True)
    order      = models.PositiveSmallIntegerField(default=0, help_text='Lower = appears first')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = 'Press / Award'
        verbose_name_plural = 'Press & Awards'
        ordering            = ['order', 'id']

    def __str__(self):
        return f'[{self.get_item_type_display()}] {self.title}'


class StoryPost(models.Model):
    """
    Admin-managed story posts displayed in the Social Gallery section.
    Each post has an image, caption, hashtag, and optional link.
    """
    image        = models.ImageField(upload_to='story_posts/', null=True, blank=True,
                                     help_text='Upload an image for this story post')
    image_url    = models.URLField(blank=True, default='',
                                   help_text='External image URL (used if no upload)')
    caption      = models.CharField(max_length=200, blank=True, default='')
    hashtag      = models.CharField(max_length=100, blank=True, default='',
                                    help_text='e.g. #BloomAddis')
    category     = models.CharField(
                       max_length=20, blank=True, default='',
                       choices=[
                           ('',         'All / Uncategorised'),
                           ('Rooms',    'Rooms'),
                           ('Suites',   'Suites'),
                           ('Dining',   'Dining'),
                           ('Wellness', 'Wellness'),
                       ],
                       help_text='Gallery category for homepage filtering',
                   )
    link         = models.URLField(blank=True, default='',
                                   help_text='Optional URL this post links to')
    is_active    = models.BooleanField(default=True)
    order        = models.PositiveSmallIntegerField(default=0,
                                                    help_text='Lower = appears first')
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = 'Story Post'
        verbose_name_plural = 'Story Posts'
        ordering            = ['order', 'id']

    def __str__(self):
        return self.caption or self.hashtag or f'Story Post #{self.pk}'


class SpecialPackage(models.Model):
    """
    Admin-managed special packages displayed on the home page.
    Order is controlled by the `order` field (ascending).
    """
    badge         = models.CharField(max_length=50, help_text='Short label e.g. "Best Value"')
    title         = models.CharField(max_length=200)
    description   = models.TextField()
    price         = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True,
                                        help_text='Leave blank to show saving_label instead')
    original_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    saving_label  = models.CharField(max_length=50, blank=True, default='',
                                     help_text='e.g. "Save 25%" — shown when price is blank')
    validity      = models.CharField(max_length=100, default='Valid year-round')
    cta_label     = models.CharField(max_length=50, default='Book Now')
    is_highlight  = models.BooleanField(default=False,
                                        help_text='Accent border / highlight card')
    is_active     = models.BooleanField(default=True)
    order         = models.PositiveSmallIntegerField(default=0,
                                                     help_text='Lower = appears first')
    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = 'Special Package'
        verbose_name_plural = 'Special Packages'
        ordering            = ['order', 'id']

    def __str__(self):
        return self.title
