from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()


class FrontOfficeConfiguration(models.Model):
    """Store Front Office policies and configuration"""
    
    # Check-In/Out Settings
    check_in_time = models.TimeField(default='14:00')
    check_out_time = models.TimeField(default='11:00')
    early_check_in_enabled = models.BooleanField(default=True)
    early_check_in_fee = models.DecimalField(max_digits=10, decimal_places=2, default=500.00)
    late_check_out_enabled = models.BooleanField(default=True)
    late_check_out_fee = models.DecimalField(max_digits=10, decimal_places=2, default=300.00)
    express_check_in = models.BooleanField(default=True)
    express_check_out = models.BooleanField(default=True)
    
    # Booking Policies
    min_advance_booking = models.IntegerField(default=1, help_text="Days")
    max_advance_booking = models.IntegerField(default=365, help_text="Days")
    cancellation_hours = models.IntegerField(default=48, help_text="Hours before check-in")
    cancellation_fee_rate = models.IntegerField(default=50, help_text="Percentage")
    no_show_fee_rate = models.IntegerField(default=100, help_text="Percentage")
    modification_allowed = models.BooleanField(default=True)
    modification_deadline_hours = models.IntegerField(default=24)
    
    # Payment & Deposits
    deposit_required = models.BooleanField(default=True)
    deposit_rate = models.IntegerField(default=30, help_text="Percentage")
    full_payment_on_checkin = models.BooleanField(default=False)
    security_deposit_enabled = models.BooleanField(default=True)
    security_deposit_amount = models.DecimalField(max_digits=10, decimal_places=2, default=500.00)
    accept_cash = models.BooleanField(default=True)
    accept_card = models.BooleanField(default=True)
    accept_mobile_payment = models.BooleanField(default=True)
    
    # Guest Services
    airport_pickup_enabled = models.BooleanField(default=True)
    airport_pickup_fee = models.DecimalField(max_digits=10, decimal_places=2, default=1500.00)
    luggage_storage_enabled = models.BooleanField(default=True)
    luggage_storage_free = models.BooleanField(default=True)
    housekeeping_daily = models.BooleanField(default=True)
    housekeeping_time = models.TimeField(default='10:00')
    room_service_enabled = models.BooleanField(default=True)
    room_service_hours_start = models.TimeField(default='06:00')
    room_service_hours_end = models.TimeField(default='23:00')
    
    # Amenities
    complimentary_breakfast = models.BooleanField(default=True)
    complimentary_wifi = models.BooleanField(default=True)
    complimentary_parking = models.BooleanField(default=True)
    gym_access_included = models.BooleanField(default=False)
    spa_services_available = models.BooleanField(default=True)
    pool_access_included = models.BooleanField(default=True)
    valet_parking_enabled = models.BooleanField(default=True)
    valet_parking_fee = models.DecimalField(max_digits=10, decimal_places=2, default=100.00)
    extra_bed_enabled = models.BooleanField(default=True)
    extra_bed_fee = models.DecimalField(max_digits=10, decimal_places=2, default=500.00)
    
    # Communication
    email_confirmation = models.BooleanField(default=True)
    sms_confirmation = models.BooleanField(default=False)
    reminder_emails = models.BooleanField(default=True)
    reminder_days_before = models.IntegerField(default=2)
    feedback_request_enabled = models.BooleanField(default=True)
    
    # Security
    id_verification_required = models.BooleanField(default=True)
    credit_card_verification = models.BooleanField(default=True)
    blacklist_check_enabled = models.BooleanField(default=True)
    key_card_system = models.BooleanField(default=True)
    security_camera_lobby = models.BooleanField(default=True)
    
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    
    class Meta:
        verbose_name = "Front Office Configuration"
        verbose_name_plural = "Front Office Configurations"
    
    def __str__(self):
        return f"Front Office Config (Updated: {self.updated_at.strftime('%Y-%m-%d')})"
