"""
Serializers for FolioCharge management.
"""
from rest_framework import serializers
from .folio_models import FolioCharge
from .models import Booking


class FolioChargeSerializer(serializers.ModelSerializer):
    """Serializer for folio charge read/list operations."""
    
    added_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = FolioCharge
        fields = [
            'id', 'booking', 'category', 'description', 'amount',
            'charged_at', 'added_by', 'added_by_name', 'notes'
        ]
        read_only_fields = ['id', 'charged_at', 'added_by']
    
    def get_added_by_name(self, obj):
        return obj.added_by.name if obj.added_by else 'System'


class FolioChargeCreateSerializer(serializers.Serializer):
    """Serializer for creating a new folio charge."""
    
    booking_id  = serializers.IntegerField(help_text='Booking ID')
    category    = serializers.ChoiceField(choices=FolioCharge.CATEGORY_CHOICES)
    description = serializers.CharField(max_length=200)
    amount      = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0.01)
    notes       = serializers.CharField(required=False, allow_blank=True, default='')
    
    def validate_booking_id(self, value):
        """Ensure booking exists and is checked-in or confirmed."""
        try:
            booking = Booking.objects.get(pk=value)
        except Booking.DoesNotExist:
            raise serializers.ValidationError('Booking not found.')
        
        # Only allow charges for active or recently completed bookings
        if booking.status not in ('confirmed', 'checked-in', 'checked-out'):
            raise serializers.ValidationError(
                f'Cannot add charges to a booking with status "{booking.status}".'
            )
        
        self._booking = booking
        return value
    
    def create(self, validated_data):
        """Create the folio charge."""
        booking_id = validated_data.pop('booking_id')
        added_by = self.context.get('request').user if self.context.get('request') else None
        
        charge = FolioCharge.objects.create(
            booking=self._booking,
            category=validated_data['category'],
            description=validated_data['description'],
            amount=validated_data['amount'],
            notes=validated_data.get('notes', ''),
            added_by=added_by
        )
        return charge


class FolioSummarySerializer(serializers.Serializer):
    """Summary of folio charges for a booking."""
    
    booking_id    = serializers.IntegerField()
    room_charges  = serializers.DecimalField(max_digits=10, decimal_places=2)
    folio_charges = serializers.DecimalField(max_digits=10, decimal_places=2)
    grand_total   = serializers.DecimalField(max_digits=10, decimal_places=2)
    charges       = FolioChargeSerializer(many=True)
    
    def to_representation(self, booking):
        """Convert a Booking instance to folio summary."""
        charges = booking.folio_charges.all()
        folio_total = sum(c.amount for c in charges)
        
        return {
            'booking_id': booking.id,
            'room_charges': booking.total_price,
            'folio_charges': folio_total,
            'grand_total': booking.total_price + folio_total,
            'charges': FolioChargeSerializer(charges, many=True).data
        }
