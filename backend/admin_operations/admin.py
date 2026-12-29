"""
Django Admin Configuration for Admin Operations
"""
from django.contrib import admin
from .models import (
    ExportHistory,
    ImportHistory,
    BulkOperationLog,
    NotificationTemplate,
    NotificationChannel,
    NotificationLog
)


@admin.register(ExportHistory)
class ExportHistoryAdmin(admin.ModelAdmin):
    list_display = ['export_type', 'format', 'record_count', 'file_size', 'created_by', 'created_at']
    list_filter = ['export_type', 'format', 'created_at']
    search_fields = ['created_by__email']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at']


@admin.register(ImportHistory)
class ImportHistoryAdmin(admin.ModelAdmin):
    list_display = ['import_type', 'file_name', 'records_imported', 'records_failed', 'status', 'created_by', 'created_at']
    list_filter = ['import_type', 'status', 'created_at']
    search_fields = ['file_name', 'created_by__email']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at', 'completed_at']


@admin.register(BulkOperationLog)
class BulkOperationLogAdmin(admin.ModelAdmin):
    list_display = ['operation_type', 'entity_type', 'success_count', 'failed_count', 'created_by', 'created_at']
    list_filter = ['operation_type', 'entity_type', 'created_at']
    search_fields = ['created_by__email']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at']


@admin.register(NotificationTemplate)
class NotificationTemplateAdmin(admin.ModelAdmin):
    list_display = ['name', 'channel', 'trigger', 'enabled', 'updated_at']
    list_filter = ['channel', 'trigger', 'enabled']
    search_fields = ['name', 'template_id']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(NotificationChannel)
class NotificationChannelAdmin(admin.ModelAdmin):
    list_display = ['name', 'channel_id', 'enabled', 'updated_at']
    list_filter = ['enabled', 'channel_id']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(NotificationLog)
class NotificationLogAdmin(admin.ModelAdmin):
    list_display = ['channel', 'recipient', 'status', 'sent_at', 'delivered_at']
    list_filter = ['channel', 'status', 'sent_at']
    search_fields = ['recipient', 'subject']
    date_hierarchy = 'sent_at'
    readonly_fields = ['sent_at', 'delivered_at', 'opened_at']
