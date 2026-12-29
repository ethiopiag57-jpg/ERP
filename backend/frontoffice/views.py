from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import FrontOfficeConfiguration
from .serializers import FrontOfficeConfigurationSerializer


class IsAdminOrFrontOfficeManager(IsAuthenticated):
    """Admin or Front Office Manager can access"""
    def has_permission(self, request, view):
        return super().has_permission(request, view) and \
               request.user.role in ['admin', 'front_office_manager']


class FrontOfficeConfigurationViewSet(viewsets.ModelViewSet):
    """API endpoint for front office configuration"""
    queryset = FrontOfficeConfiguration.objects.all()
    serializer_class = FrontOfficeConfigurationSerializer
    permission_classes = [IsAdminOrFrontOfficeManager]
    
    def get_queryset(self):
        """Return single configuration object or create if doesn't exist"""
        config, created = FrontOfficeConfiguration.objects.get_or_create(id=1)
        return FrontOfficeConfiguration.objects.filter(id=config.id)
    
    def list(self, request):
        """Return configuration as grouped object"""
        config = FrontOfficeConfiguration.objects.first()
        if not config:
            config = FrontOfficeConfiguration.objects.create()
        
        serializer = self.get_serializer(config)
        return Response(serializer.data)
    
    def update(self, request, pk=None):
        """Update configuration from nested object"""
        config = FrontOfficeConfiguration.objects.first()
        if not config:
            config = FrontOfficeConfiguration.objects.create()
        
        # Update from nested structure
        data = request.data
        
        # Update check-in/out settings
        if 'checkInOut' in data:
            cio = data['checkInOut']
            config.check_in_time = cio.get('checkInTime', config.check_in_time)
            config.check_out_time = cio.get('checkOutTime', config.check_out_time)
            config.early_check_in_enabled = cio.get('earlyCheckInEnabled', config.early_check_in_enabled)
            config.early_check_in_fee = cio.get('earlyCheckInFee', config.early_check_in_fee)
            config.late_check_out_enabled = cio.get('lateCheckOutEnabled', config.late_check_out_enabled)
            config.late_check_out_fee = cio.get('lateCheckOutFee', config.late_check_out_fee)
            config.express_check_in = cio.get('expressCheckIn', config.express_check_in)
            config.express_check_out = cio.get('expressCheckOut', config.express_check_out)
        
        # Update booking policies
        if 'bookingPolicies' in data:
            bp = data['bookingPolicies']
            config.min_advance_booking = bp.get('minAdvanceBooking', config.min_advance_booking)
            config.max_advance_booking = bp.get('maxAdvanceBooking', config.max_advance_booking)
            config.cancellation_hours = bp.get('cancellationHours', config.cancellation_hours)
            config.cancellation_fee_rate = bp.get('cancellationFeeRate', config.cancellation_fee_rate)
            config.no_show_fee_rate = bp.get('noShowFeeRate', config.no_show_fee_rate)
            config.modification_allowed = bp.get('modificationAllowed', config.modification_allowed)
            config.modification_deadline_hours = bp.get('modificationDeadlineHours', config.modification_deadline_hours)
        
        # Update payment & deposits
        if 'paymentDeposits' in data:
            pd = data['paymentDeposits']
            config.deposit_required = pd.get('depositRequired', config.deposit_required)
            config.deposit_rate = pd.get('depositRate', config.deposit_rate)
            config.full_payment_on_checkin = pd.get('fullPaymentOnCheckin', config.full_payment_on_checkin)
            config.security_deposit_enabled = pd.get('securityDepositEnabled', config.security_deposit_enabled)
            config.security_deposit_amount = pd.get('securityDepositAmount', config.security_deposit_amount)
            config.accept_cash = pd.get('acceptCash', config.accept_cash)
            config.accept_card = pd.get('acceptCard', config.accept_card)
            config.accept_mobile_payment = pd.get('acceptMobilePayment', config.accept_mobile_payment)
        
        config.updated_by = request.user
        config.save()
        
        serializer = self.get_serializer(config)
        return Response({
            'success': True,
            'message': 'Front office configuration updated successfully',
            'data': serializer.data
        })
