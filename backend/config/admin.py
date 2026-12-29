from django.contrib import admin
from .models import SystemSettings, ConfigBackup, HotelSettings, SpecialPackage, StoryPost, SocialFeedConfig, PressAward


@admin.register(SystemSettings)
class SystemSettingsAdmin(admin.ModelAdmin):
    list_display = ['category', 'key', 'value', 'is_secret', 'updated_at', 'updated_by']
    list_filter = ['category', 'is_secret', 'updated_at']
    search_fields = ['key', 'value', 'description']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Setting Information', {
            'fields': ('category', 'key', 'value', 'is_secret')
        }),
        ('Description', {
            'fields': ('description',)
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at', 'updated_by'),
            'classes': ('collapse',)
        }),
    )


@admin.register(ConfigBackup)
class ConfigBackupAdmin(admin.ModelAdmin):
    list_display = ['name', 'backup_type', 'size_bytes', 'created_at', 'created_by']
    list_filter = ['backup_type', 'created_at']
    search_fields = ['name']
    readonly_fields = ['created_at', 'size_bytes']
    
    def has_change_permission(self, request, obj=None):
        # Backups should not be editable
        return False

@admin.register(HotelSettings)
class HotelSettingsAdmin(admin.ModelAdmin):
    list_display = ['hotel_name', 'city', 'country', 'currency', 'updated_at', 'updated_by']
    readonly_fields = ['updated_at', 'updated_by']

    def has_add_permission(self, request):
        # Singleton — block creating a second row via admin
        return not HotelSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(SpecialPackage)
class SpecialPackageAdmin(admin.ModelAdmin):
    list_display = ['title', 'badge', 'price', 'is_highlight', 'is_active', 'order', 'updated_at']
    list_filter  = ['is_active', 'is_highlight']
    search_fields = ['title', 'badge', 'description']
    list_editable = ['order', 'is_active', 'is_highlight']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(StoryPost)
class StoryPostAdmin(admin.ModelAdmin):
    list_display  = ['id', 'caption', 'hashtag', 'is_active', 'order', 'updated_at']
    list_filter   = ['is_active']
    search_fields = ['caption', 'hashtag']
    list_editable = ['order', 'is_active']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(SocialFeedConfig)
class SocialFeedConfigAdmin(admin.ModelAdmin):
    list_display  = ['__str__', 'instagram_enabled', 'instagram_user_id', 'instagram_posts_limit', 'updated_at']
    readonly_fields = ['updated_at', 'updated_by', '_instagram_cache_at']

    def has_add_permission(self, request):
        return not SocialFeedConfig.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(PressAward)
class PressAwardAdmin(admin.ModelAdmin):
    list_display  = ['id', 'item_type', 'year', 'title', 'body', 'icon', 'color', 'is_active', 'order']
    list_filter   = ['item_type', 'is_active']
    search_fields = ['title', 'body', 'quote']
    list_editable = ['order', 'is_active']
    readonly_fields = ['created_at', 'updated_at']
