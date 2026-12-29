from django.contrib import admin
from .models import FrontOfficeConfiguration


@admin.register(FrontOfficeConfiguration)
class FrontOfficeConfigurationAdmin(admin.ModelAdmin):
    fieldsets = (
        ('Check-In/Out', {
            'fields': ('check_in_time', 'check_out_time', 'early_check_in_enabled', 
                      'early_check_in_fee', 'late_check_out_enabled', 'late_check_out_fee',
                      'express_check_in', 'express_check_out')
        }),
        ('Booking Policies', {
            'fields': ('min_advance_booking', 'max_advance_booking', 'cancellation_hours',
                      'cancellation_fee_rate', 'no_show_fee_rate', 'modification_allowed',
                      'modification_deadline_hours')
        }),
        ('Payment & Deposits', {
            'fields': ('deposit_required', 'deposit_rate', 'full_payment_on_checkin',
                      'security_deposit_enabled', 'security_deposit_amount', 'accept_cash',
                      'accept_card', 'accept_mobile_payment')
        }),
        ('Guest Services', {
            'fields': ('airport_pickup_enabled', 'airport_pickup_fee', 'luggage_storage_enabled',
                      'luggage_storage_free', 'housekeeping_daily', 'housekeeping_time',
                      'room_service_enabled', 'room_service_hours_start', 'room_service_hours_end')
        }),
        ('Amenities', {
            'fields': ('complimentary_breakfast', 'complimentary_wifi', 'complimentary_parking',
                      'gym_access_included', 'spa_services_available', 'pool_access_included',
                      'valet_parking_enabled', 'valet_parking_fee', 'extra_bed_enabled', 'extra_bed_fee')
        }),
        ('Communication', {
            'fields': ('email_confirmation', 'sms_confirmation', 'reminder_emails',
                      'reminder_days_before', 'feedback_request_enabled')
        }),
        ('Security', {
            'fields': ('id_verification_required', 'credit_card_verification', 'blacklist_check_enabled',
                      'key_card_system', 'security_camera_lobby')
        }),
        ('Metadata', {
            'fields': ('updated_at', 'updated_by'),
            'classes': ('collapse',)
        }),
    )
    
    readonly_fields = ['updated_at']
    
    def has_add_permission(self, request):
        # Only allow one configuration
        return not FrontOfficeConfiguration.objects.exists()
    
    def has_delete_permission(self, request, obj=None):
        # Cannot delete configuration
        return False
