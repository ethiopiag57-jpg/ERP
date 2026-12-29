from rest_framework import serializers
from .models import FrontOfficeConfiguration


class FrontOfficeConfigurationSerializer(serializers.ModelSerializer):
    class Meta:
        model = FrontOfficeConfiguration
        fields = '__all__'
        read_only_fields = ['updated_at', 'updated_by']
    
    def to_representation(self, instance):
        """Return nested structure for frontend"""
        data = super().to_representation(instance)
        
        return {
            'checkInOut': {
                'checkInTime': data['check_in_time'],
                'checkOutTime': data['check_out_time'],
                'earlyCheckInEnabled': data['early_check_in_enabled'],
                'earlyCheckInFee': float(data['early_check_in_fee']),
                'lateCheckOutEnabled': data['late_check_out_enabled'],
                'lateCheckOutFee': float(data['late_check_out_fee']),
                'expressCheckIn': data['express_check_in'],
                'expressCheckOut': data['express_check_out'],
            },
            'bookingPolicies': {
                'minAdvanceBooking': data['min_advance_booking'],
                'maxAdvanceBooking': data['max_advance_booking'],
                'cancellationHours': data['cancellation_hours'],
                'cancellationFeeRate': data['cancellation_fee_rate'],
                'noShowFeeRate': data['no_show_fee_rate'],
                'modificationAllowed': data['modification_allowed'],
                'modificationDeadlineHours': data['modification_deadline_hours'],
            },
            'paymentDeposits': {
                'depositRequired': data['deposit_required'],
                'depositRate': data['deposit_rate'],
                'fullPaymentOnCheckin': data['full_payment_on_checkin'],
                'securityDepositEnabled': data['security_deposit_enabled'],
                'securityDepositAmount': float(data['security_deposit_amount']),
                'acceptCash': data['accept_cash'],
                'acceptCard': data['accept_card'],
                'acceptMobilePayment': data['accept_mobile_payment'],
            },
            'guestServices': {
                'airportPickupEnabled': data['airport_pickup_enabled'],
                'airportPickupFee': float(data['airport_pickup_fee']),
                'luggageStorageEnabled': data['luggage_storage_enabled'],
                'luggageStorageFree': data['luggage_storage_free'],
                'housekeepingDaily': data['housekeeping_daily'],
                'housekeepingTime': data['housekeeping_time'],
                'roomServiceEnabled': data['room_service_enabled'],
                'roomServiceHoursStart': data['room_service_hours_start'],
                'roomServiceHoursEnd': data['room_service_hours_end'],
            },
            'amenities': {
                'complimentaryBreakfast': data['complimentary_breakfast'],
                'complimentaryWifi': data['complimentary_wifi'],
                'complimentaryParking': data['complimentary_parking'],
                'gymAccessIncluded': data['gym_access_included'],
                'spaServicesAvailable': data['spa_services_available'],
                'poolAccessIncluded': data['pool_access_included'],
                'valetParkingEnabled': data['valet_parking_enabled'],
                'valetParkingFee': float(data['valet_parking_fee']),
                'extraBedEnabled': data['extra_bed_enabled'],
                'extraBedFee': float(data['extra_bed_fee']),
            },
            'communication': {
                'emailConfirmation': data['email_confirmation'],
                'smsConfirmation': data['sms_confirmation'],
                'reminderEmails': data['reminder_emails'],
                'reminderDaysBefore': data['reminder_days_before'],
                'feedbackRequestEnabled': data['feedback_request_enabled'],
            },
            'security': {
                'idVerificationRequired': data['id_verification_required'],
                'creditCardVerification': data['credit_card_verification'],
                'blacklistCheckEnabled': data['blacklist_check_enabled'],
                'keyCardSystem': data['key_card_system'],
                'securityCameraLobby': data['security_camera_lobby'],
            },
            'metadata': {
                'updatedAt': data['updated_at'],
                'updatedBy': data['updated_by']
            }
        }
