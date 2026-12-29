"""
Serializers for the bookings app.
"""
from datetime import date
from decimal import Decimal
from django.db.models import Q
from django.utils import timezone
from rest_framework import serializers
from rooms.models import Room
from .models import Booking


class AssignedUnitSerializer(serializers.Serializer):
    """Minimal physical room unit snapshot embedded in booking responses."""
    id          = serializers.IntegerField()
    room_number = serializers.CharField()
    floor       = serializers.IntegerField(allow_null=True)
    status      = serializers.CharField()


class BookingSerializer(serializers.ModelSerializer):
    """Full booking detail — used for read responses."""
    assigned_unit_detail = serializers.SerializerMethodField()

    class Meta:
        model  = Booking
        fields = [
            'id', 'room', 'room_name', 'room_image',
            'guest', 'guest_name', 'guest_email', 'guest_phone', 'special_requests',
            'check_in', 'check_out', 'nights',
            'price_per_night', 'total_price',
            'adults', 'kids',
            'status', 'payment_status',
            'assigned_unit', 'assigned_unit_detail',
            'confirmation_code', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'confirmation_code', 'created_at', 'updated_at',
                            'room_name', 'room_image', 'price_per_night', 'nights', 'total_price']

    def get_assigned_unit_detail(self, obj):
        if obj.assigned_unit_id is None:
            return None
        return AssignedUnitSerializer(obj.assigned_unit).data


class BookingSummarySerializer(serializers.ModelSerializer):
    """
    Lightweight serializer for listing bookings (used in Guest + Admin portals).
    Includes guest_email, guest_phone, and price_per_night so the frontend
    apiBookingToBooking() mapper can read all required fields from list endpoints.
    """
    assigned_unit_detail = serializers.SerializerMethodField()

    class Meta:
        model  = Booking
        fields = [
            'id', 'room', 'room_name', 'room_image',
            'guest', 'guest_name', 'guest_email', 'guest_phone',
            'special_requests',
            'check_in', 'check_out', 'nights',
            'price_per_night', 'total_price', 'adults', 'kids',
            'status', 'payment_status',
            'assigned_unit', 'assigned_unit_detail',
            'confirmation_code', 'created_at', 'updated_at',
        ]

    def get_assigned_unit_detail(self, obj):
        if obj.assigned_unit_id is None:
            return None
        return AssignedUnitSerializer(obj.assigned_unit).data


class BookingCreateSerializer(serializers.Serializer):
    """
    Matches BookingPage.tsx payload exactly.
    Validates room availability and calculates pricing server-side.
    guest_phone is optional (allow_blank) — some guests may not provide it.
    """
    room_id          = serializers.IntegerField()
    check_in         = serializers.DateField()
    check_out        = serializers.DateField()
    adults           = serializers.IntegerField(min_value=1, max_value=10)
    kids             = serializers.IntegerField(min_value=0, max_value=10, default=0)
    guest_name       = serializers.CharField(max_length=200)
    guest_email      = serializers.EmailField()
    guest_phone      = serializers.CharField(max_length=30, required=False,
                                              allow_blank=True, default='')
    special_requests = serializers.CharField(required=False, allow_blank=True, default='')
    payment_method   = serializers.ChoiceField(
        choices=['pay_now', 'pay_on_arrival'],
        required=False,
        default='pay_on_arrival',
    )

    def validate_room_id(self, value):
        try:
            room = Room.objects.get(pk=value, is_available=True)
        except Room.DoesNotExist:
            raise serializers.ValidationError('Room not found or unavailable.')
        self._room = room
        return value

    def validate(self, attrs):
        ci   = attrs['check_in']
        co   = attrs['check_out']
        room = self._room

        # Date logic — allow today as check-in (same-day arrival is valid)
        # Use timezone.localdate() so it respects Africa/Addis_Ababa, not UTC
        local_today = timezone.localdate()
        if ci < local_today:
            raise serializers.ValidationError({'check_in': 'Check-in cannot be in the past.'})
        if co <= ci:
            raise serializers.ValidationError({'check_out': 'Check-out must be after check-in.'})

        # Capacity
        total = attrs['adults'] + attrs.get('kids', 0)
        if total > room.max_person:
            raise serializers.ValidationError(
                {'adults': f'This room fits a maximum of {room.max_person} guests.'}
            )

        # Availability — count overlapping active bookings vs. total room quantity
        overlap_count = Booking.objects.filter(
            room=room,
            status__in=['pending', 'confirmed', 'checked-in'],
        ).filter(
            Q(check_in__lt=co) & Q(check_out__gt=ci)
        ).count()

        if overlap_count >= room.quantity:
            raise serializers.ValidationError(
                'The room is not available for the selected dates.'
            )

        return attrs

    def create(self, validated_data):
        room     = self._room
        ci       = validated_data['check_in']
        co       = validated_data['check_out']
        nights   = (co - ci).days
        subtotal = room.price * nights
        tax      = subtotal * Decimal('0.15')
        total    = subtotal + tax

        payment_method = validated_data.get('payment_method', 'pay_on_arrival')
        payment_status = 'paid' if payment_method == 'pay_now' else 'unpaid'

        booking = Booking.objects.create(
            room             = room,
            room_name        = room.name,
            room_image       = str(room.image_lg) if room.image_lg else '',
            guest            = validated_data.get('guest'),
            guest_name       = validated_data['guest_name'],
            guest_email      = validated_data['guest_email'],
            guest_phone      = validated_data.get('guest_phone', ''),
            special_requests = validated_data.get('special_requests', ''),
            check_in         = ci,
            check_out        = co,
            nights           = nights,
            price_per_night  = room.price,
            total_price      = round(total, 2),
            adults           = validated_data['adults'],
            kids             = validated_data.get('kids', 0),
            status           = 'confirmed',   # auto-confirm on create
            payment_status   = payment_status,
        )
        return booking


class AdminBookingCreateSerializer(serializers.Serializer):
    """
    Admin-only booking creation.
    Bypasses the past-date restriction so admins can log walk-in / back-dated bookings.
    Supports an optional price_override to set a custom rate.
    """
    room_id          = serializers.IntegerField()
    check_in         = serializers.DateField()
    check_out        = serializers.DateField()
    adults           = serializers.IntegerField(min_value=1, max_value=20)
    kids             = serializers.IntegerField(min_value=0, max_value=20, default=0)
    guest_name       = serializers.CharField(max_length=200)
    guest_email      = serializers.EmailField()
    guest_phone      = serializers.CharField(max_length=30, allow_blank=True, default='')
    special_requests = serializers.CharField(required=False, allow_blank=True, default='')
    payment_method   = serializers.ChoiceField(
        choices=['pay_now', 'pay_on_arrival'],
        required=False,
        default='pay_on_arrival',
    )
    status           = serializers.ChoiceField(
        choices=['pending', 'confirmed', 'checked-in'],
        required=False,
        default='confirmed',
    )
    price_override   = serializers.DecimalField(
        max_digits=8, decimal_places=2,
        required=False, allow_null=True,
        help_text='Override the room price per night (admin only).',
    )
    guest_id         = serializers.IntegerField(
        required=False, allow_null=True,
        help_text='Link to an existing guest account by user ID.',
    )

    def validate_room_id(self, value):
        try:
            room = Room.objects.get(pk=value)
        except Room.DoesNotExist:
            raise serializers.ValidationError('Room not found.')
        self._room = room
        return value

    def validate(self, attrs):
        ci   = attrs['check_in']
        co   = attrs['check_out']
        room = self._room

        if co <= ci:
            raise serializers.ValidationError({'check_out': 'Check-out must be after check-in.'})

        total_guests = attrs['adults'] + attrs.get('kids', 0)
        if total_guests > room.max_person:
            raise serializers.ValidationError(
                {'adults': f'This room fits a maximum of {room.max_person} guests.'}
            )

        # Availability check (skip for admin-confirmed back-dated bookings)
        if attrs.get('status') not in ('checked-in', 'checked-out'):
            overlap_count = Booking.objects.filter(
                room=room,
                status__in=['pending', 'confirmed', 'checked-in'],
            ).filter(
                Q(check_in__lt=co) & Q(check_out__gt=ci)
            ).count()
            if overlap_count >= room.quantity:
                raise serializers.ValidationError(
                    'The room is not available for the selected dates.'
                )
        return attrs

    def create(self, validated_data):
        from django.contrib.auth import get_user_model
        User = get_user_model()

        room           = self._room
        ci             = validated_data['check_in']
        co             = validated_data['check_out']
        nights         = (co - ci).days
        price_override = validated_data.get('price_override')
        rate           = Decimal(str(price_override)) if price_override else room.price
        subtotal       = rate * nights
        tax            = subtotal * Decimal('0.15')
        total          = subtotal + tax

        payment_method = validated_data.get('payment_method', 'pay_on_arrival')
        payment_status = 'paid' if payment_method == 'pay_now' else 'unpaid'

        # Resolve guest account
        guest = None
        guest_id = validated_data.get('guest_id')
        if guest_id:
            try:
                guest = User.objects.get(pk=guest_id, role='guest')
            except User.DoesNotExist:
                pass

        booking = Booking.objects.create(
            room             = room,
            room_name        = room.name,
            room_image       = str(room.image_lg) if room.image_lg else '',
            guest            = guest,
            guest_name       = validated_data['guest_name'],
            guest_email      = validated_data['guest_email'],
            guest_phone      = validated_data.get('guest_phone', ''),
            special_requests = validated_data.get('special_requests', ''),
            check_in         = ci,
            check_out        = co,
            nights           = nights,
            price_per_night  = rate,
            total_price      = round(total, 2),
            adults           = validated_data['adults'],
            kids             = validated_data.get('kids', 0),
            status           = validated_data.get('status', 'confirmed'),
            payment_status   = payment_status,
        )
        return booking


class BookingChargeUpdateSerializer(serializers.Serializer):
    """PATCH /api/v1/bookings/admin/<id>/charges/ — update price and recalculate total."""
    price_per_night = serializers.DecimalField(max_digits=8, decimal_places=2,
                                               min_value=Decimal('0.01'))
    tax_rate        = serializers.DecimalField(
        max_digits=5, decimal_places=4,
        required=False, default=Decimal('0.15'),
        min_value=Decimal('0'), max_value=Decimal('1'),
    )
    note = serializers.CharField(required=False, allow_blank=True, default='')


class BookingStatusUpdateSerializer(serializers.Serializer):
    """PATCH body for updating booking or payment status."""
    status           = serializers.ChoiceField(choices=Booking.STATUS_CHOICES,         required=False)
    payment_status   = serializers.ChoiceField(choices=Booking.PAYMENT_STATUS_CHOICES, required=False)
    special_requests = serializers.CharField(required=False, allow_blank=True)

    VALID_TRANSITIONS = {
        'pending':      {'confirmed', 'cancelled'},
        'confirmed':    {'checked-in', 'cancelled'},
        'checked-in':   {'checked-out'},
        'checked-out':  set(),
        'cancelled':    set(),
    }

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError('Provide at least one of: status, payment_status, special_requests')

        new_status = attrs.get('status')
        if new_status and self.context.get('current_status'):
            current = self.context['current_status']
            allowed = self.VALID_TRANSITIONS.get(current, set())
            if new_status not in allowed:
                raise serializers.ValidationError({
                    'status': (
                        f'Cannot transition from "{current}" to "{new_status}". '
                        f'Allowed: {sorted(allowed) or "none (terminal state)"}.'
                    )
                })
        return attrs
