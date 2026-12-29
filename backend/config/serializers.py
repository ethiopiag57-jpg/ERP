from rest_framework import serializers
from .models import SystemSettings, ConfigBackup, HotelSettings, SpecialPackage, StoryPost, SocialFeedConfig, PressAward


class SystemSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemSettings
        fields = ['id', 'category', 'key', 'value', 'is_secret', 'description', 'updated_at', 'updated_by']
        read_only_fields = ['updated_at', 'updated_by']
    
    def to_representation(self, instance):
        """Hide secret values in API responses"""
        data = super().to_representation(instance)
        if data.get('is_secret'):
            data['value'] = '***'
        return data


class ConfigBackupSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    size_mb = serializers.SerializerMethodField()

    def get_created_by_name(self, obj):
        if obj.created_by:
            return getattr(obj.created_by, 'name', None) or obj.created_by.email
        return None
    
    class Meta:
        model = ConfigBackup
        fields = ['id', 'name', 'backup_type', 'backup_data', 'size_bytes', 'size_mb', 
                  'created_at', 'created_by', 'created_by_name']
        read_only_fields = ['created_at', 'created_by', 'size_bytes']
    
    def get_size_mb(self, obj):
        """Convert size to MB"""
        return round(obj.size_bytes / (1024 * 1024), 2)


class HotelSettingsSerializer(serializers.ModelSerializer):
    """
    Serializer for the HotelSettings singleton.
    logo_image / favicon_image accept file uploads (multipart/form-data).
    logo_image_url / favicon_image_url expose the absolute media URL.
    """
    logo_image_url    = serializers.SerializerMethodField(read_only=True)
    favicon_image_url = serializers.SerializerMethodField(read_only=True)
    updated_by_name   = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = HotelSettings
        fields = [
            # General
            'hotel_name', 'tagline', 'description',
            'address', 'city', 'country', 'postal_code', 'website',
            'phone', 'phone2', 'email', 'events_email',
            # Logo / Favicon
            'logo_url', 'logo_image', 'logo_image_url',
            'favicon_url', 'favicon_image', 'favicon_image_url',
            # Social
            'facebook_url', 'instagram_url', 'twitter_url',
            'linkedin_url', 'youtube_url', 'tiktok_url',
            # Finance
            'currency', 'tax_rate',
            # Hours
            'check_in_from', 'check_in_to', 'check_out_by', 'late_checkout',
            'restaurant_breakfast', 'restaurant_lunch', 'restaurant_dinner', 'bar_hours',
            'pool_hours', 'gym_hours', 'spa_hours',
            # Policies
            'cancel_policy', 'min_stay',
            # Access
            'wifi', 'wifi_pass',
            # Security
            'max_login_attempts', 'session_timeout', 'two_factor_auth', 'ip_whitelist',
            # Branding
            'primary_color', 'secondary_color', 'custom_css',
            # Integrations
            'google_analytics_id', 'facebook_pixel_id', 'google_maps_api_key',
            # Backup / Maintenance
            'auto_backup_enabled', 'backup_frequency', 'backup_retention',
            'maintenance_mode', 'maintenance_message',
            # Notifications
            'booking_email_notif', 'check_in_email_notif', 'payment_email_notif',
            'booking_sms_notif', 'check_in_sms_notif',
            # Meta
            'updated_at', 'updated_by_name',
        ]
        read_only_fields = ['updated_at', 'updated_by_name', 'logo_image_url', 'favicon_image_url']

    def get_logo_image_url(self, obj):
        request = self.context.get('request')
        if obj.logo_image and request:
            return request.build_absolute_uri(obj.logo_image.url)
        return None

    def get_favicon_image_url(self, obj):
        request = self.context.get('request')
        if obj.favicon_image and request:
            return request.build_absolute_uri(obj.favicon_image.url)
        return None

    def get_updated_by_name(self, obj):
        if obj.updated_by:
            name = getattr(obj.updated_by, 'name', None) \
                or getattr(obj.updated_by, 'get_full_name', lambda: None)() \
                or obj.updated_by.email
            return name
        return None

    def update(self, instance, validated_data):
        request = self.context.get('request')
        if request and request.user and request.user.is_authenticated:
            validated_data['updated_by'] = request.user
        return super().update(instance, validated_data)


class SocialFeedConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialFeedConfig
        fields = [
            'instagram_access_token', 'instagram_user_id',
            'instagram_posts_limit', 'instagram_cache_minutes',
            'instagram_enabled', 'updated_at',
        ]
        read_only_fields = ['updated_at']
        extra_kwargs = {
            'instagram_access_token': {'write_only': True},
        }

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Mask token in reads — return only whether it's set
        data['instagram_token_set'] = bool(instance.instagram_access_token)
        return data


class StoryPostSerializer(serializers.ModelSerializer):
    image_file_url = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = StoryPost
        fields = [
            'id', 'image', 'image_file_url', 'image_url',
            'caption', 'hashtag', 'category', 'link',
            'is_active', 'order', 'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at', 'image_file_url']

    def get_image_file_url(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return None


class SpecialPackageSerializer(serializers.ModelSerializer):
    class Meta:
        model = SpecialPackage
        fields = [
            'id', 'badge', 'title', 'description',
            'price', 'original_price', 'saving_label',
            'validity', 'cta_label', 'is_highlight',
            'is_active', 'order', 'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']


class PressAwardSerializer(serializers.ModelSerializer):
    class Meta:
        model = PressAward
        fields = [
            'id', 'item_type', 'year', 'title', 'body', 'quote',
            'icon', 'color', 'is_active', 'order', 'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']
