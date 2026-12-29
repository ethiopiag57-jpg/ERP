"""
Serializers for Admin Operations
"""
from rest_framework import serializers
from .models import (
    ExportHistory,
    ImportHistory,
    BulkOperationLog,
    NotificationTemplate,
    NotificationChannel,
    NotificationLog,
    StringConfiguration,
)


class ExportHistorySerializer(serializers.ModelSerializer):
    created_by_email = serializers.EmailField(source='created_by.email', read_only=True)
    
    class Meta:
        model = ExportHistory
        fields = [
            'id', 'export_type', 'format', 'date_from', 'date_to',
            'file_path', 'file_size', 'record_count',
            'created_by_email', 'created_at'
        ]


class ImportHistorySerializer(serializers.ModelSerializer):
    created_by_email = serializers.EmailField(source='created_by.email', read_only=True)
    
    class Meta:
        model = ImportHistory
        fields = [
            'id', 'import_type', 'file_name', 'records_processed',
            'records_imported', 'records_failed', 'status', 'error_log',
            'created_by_email', 'created_at', 'completed_at'
        ]


class BulkOperationLogSerializer(serializers.ModelSerializer):
    created_by_email = serializers.EmailField(source='created_by.email', read_only=True)
    
    class Meta:
        model = BulkOperationLog
        fields = [
            'id', 'operation_type', 'entity_type', 'entity_ids',
            'success_count', 'failed_count', 'details',
            'created_by_email', 'created_at'
        ]


class NotificationTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationTemplate
        fields = [
            'id', 'template_id', 'name', 'channel', 'trigger',
            'subject', 'body', 'enabled', 'recipients',
            'created_at', 'updated_at'
        ]


class NotificationChannelSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationChannel
        fields = [
            'id', 'channel_id', 'name', 'enabled', 'config',
            'created_at', 'updated_at'
        ]


class NotificationLogSerializer(serializers.ModelSerializer):
    template_name = serializers.CharField(source='template.name', read_only=True)
    
    class Meta:
        model = NotificationLog
        fields = [
            'id', 'template', 'template_name', 'channel', 'recipient',
            'subject', 'status', 'error_message',
            'sent_at', 'delivered_at', 'opened_at'
        ]


class StringConfigurationSerializer(serializers.ModelSerializer):
    """Serializer for hotel-wide string configurations — singleton pattern"""
    updated_by_name = serializers.SerializerMethodField()

    def get_updated_by_name(self, obj):
        if obj.updated_by:
            return getattr(obj.updated_by, 'name', None) or obj.updated_by.email
        return None
    
    class Meta:
        model = StringConfiguration
        fields = [
            'id',
            # Hotel Branding
            'hotel_description',
            'welcome_message',
            'checkout_message',
            # Email Templates
            'booking_confirmation_subject',
            'booking_confirmation_body',
            'cancellation_email_subject',
            'cancellation_email_body',
            'check_in_email_subject',
            'check_in_email_body',
            'payment_receipt_subject',
            'payment_receipt_body',
            # SMS Templates
            'booking_confirmation_sms',
            'check_in_reminder_sms',
            'checkout_reminder_sms',
            # Push Notifications
            'booking_push_title',
            'booking_push_body',
            # Support
            'support_phone',
            'support_email',
            'support_hours',
            'faq_intro_text',
            # Legal
            'terms_of_service',
            'privacy_policy',
            'cancellation_policy',
            # Error Messages
            'error_booking_failed',
            'error_payment_failed',
            'error_room_unavailable',
            # Success Messages
            'success_booking_created',
            'success_payment_processed',
            'updated_at',
            'updated_by_name',
        ]
        read_only_fields = ['id', 'updated_at', 'updated_by_name']

    def validate_hotel_description(self, value):
        if not value or len(value.strip()) < 10:
            raise serializers.ValidationError("Hotel description must be at least 10 characters.")
        if len(value) > 2000:
            raise serializers.ValidationError("Hotel description cannot exceed 2000 characters.")
        return value

    def validate_booking_confirmation_sms(self, value):
        if len(value) > 160:
            raise serializers.ValidationError("SMS cannot exceed 160 characters.")
        return value

    def validate_check_in_reminder_sms(self, value):
        if len(value) > 160:
            raise serializers.ValidationError("SMS cannot exceed 160 characters.")
        return value

    def validate_checkout_reminder_sms(self, value):
        if len(value) > 160:
            raise serializers.ValidationError("SMS cannot exceed 160 characters.")
        return value

    def update(self, instance, validated_data):
        """Track who updated the config."""
        request = self.context.get('request')
        if request and request.user:
            validated_data['updated_by'] = request.user
        return super().update(instance, validated_data)
