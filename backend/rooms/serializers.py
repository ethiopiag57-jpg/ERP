"""
Serializers for the rooms app.
"""
from rest_framework import serializers
from .models import Room, RoomImage, Facility, RoomFacility, PhysicalRoom


def _media_url(request, path_or_field) -> str:
    """
    Return a proper absolute URL for a media file.
    Uses the incoming request to build the URL so it always matches
    whatever host/port the API is being served from — works in dev
    (localhost:8000) and production alike, and goes through Vite proxy.
    Falls back to the relative /media/ path if no request is available.
    """
    if not path_or_field:
        return ''
    url = str(path_or_field)
    if url.startswith('http'):
        return url                          # already absolute
    # Ensure it starts with /media/
    if not url.startswith('/'):
        url = '/media/' + url.lstrip('/')
    if request is not None:
        return request.build_absolute_uri(url)
    return url                              # relative fallback


class FacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model  = Facility
        fields = ['id', 'name', 'icon_name']


class RoomImageSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model  = RoomImage
        fields = ['id', 'image', 'order']

    def get_image(self, obj):
        req = self.context.get('request')
        return _media_url(req, obj.image.url if obj.image else '')


class RoomSerializer(serializers.ModelSerializer):
    """Full room details including facilities and gallery images."""
    facilities = serializers.SerializerMethodField()
    images     = RoomImageSerializer(source='gallery', many=True, read_only=True)
    image      = serializers.SerializerMethodField()
    image_lg   = serializers.SerializerMethodField()

    class Meta:
        model  = Room
        fields = [
            'id', 'name', 'description', 'size', 'max_person',
            'price', 'tier', 'is_available', 'quantity',
            'image', 'image_lg', 'images',
            'facilities',
            'created_at', 'updated_at',
        ]

    def get_image(self, obj):
        req = self.context.get('request')
        return _media_url(req, obj.image.url if obj.image else '')

    def get_image_lg(self, obj):
        req = self.context.get('request')
        return _media_url(req, obj.image_lg.url if obj.image_lg else '')

    def get_facilities(self, obj):
        return FacilitySerializer(
            [rf.facility for rf in obj.facilities.select_related('facility').all()],
            many=True,
            context=self.context,
        ).data


class RoomListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for room listing cards."""
    image    = serializers.SerializerMethodField()
    image_lg = serializers.SerializerMethodField()

    class Meta:
        model  = Room
        fields = ['id', 'name', 'size', 'max_person', 'price', 'tier', 'is_available', 'quantity', 'image', 'image_lg']

    def get_image(self, obj):
        req = self.context.get('request')
        return _media_url(req, obj.image.url if obj.image else '')

    def get_image_lg(self, obj):
        req = self.context.get('request')
        return _media_url(req, obj.image_lg.url if obj.image_lg else '')


class RoomWriteSerializer(serializers.ModelSerializer):
    """Used by admin to create/update rooms. Handles both JSON and multipart/FormData."""
    facility_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False
    )
    # Make image fields optional so PATCH without new file upload doesn't error
    image    = serializers.ImageField(required=False, allow_null=True, allow_empty_file=True)
    image_lg = serializers.ImageField(required=False, allow_null=True, allow_empty_file=True)

    class Meta:
        model  = Room
        fields = [
            'name', 'description', 'size', 'max_person',
            'price', 'tier', 'is_available', 'quantity',
            'image', 'image_lg',
            'facility_ids',
        ]
        extra_kwargs = {
            'description': {'required': False, 'allow_blank': True},
        }

    def to_internal_value(self, data):
        """
        FormData sends repeated keys (facility_ids=1&facility_ids=2).
        DRF QueryDict.getlist() handles this, but the ListField needs the
        values as actual integers — handle both multipart and JSON bodies.
        """
        # If data is a QueryDict (multipart), extract the list manually
        if hasattr(data, 'getlist'):
            mutable = data.copy()
            raw_ids = mutable.getlist('facility_ids')
            if raw_ids:
                mutable.setlist('facility_ids', raw_ids)
            data = mutable
        return super().to_internal_value(data)

    def _set_facilities(self, room, ids):
        RoomFacility.objects.filter(room=room).delete()
        for fid in ids:
            RoomFacility.objects.get_or_create(room=room, facility_id=fid)

    def create(self, validated_data):
        ids = validated_data.pop('facility_ids', [])
        room = Room.objects.create(**validated_data)
        self._set_facilities(room, ids)
        return room

    def update(self, instance, validated_data):
        ids = validated_data.pop('facility_ids', None)
        for attr, value in validated_data.items():
            # Don't overwrite existing image if no new file was uploaded
            if attr in ('image', 'image_lg') and not value:
                continue
            setattr(instance, attr, value)
        instance.save()
        if ids is not None:
            self._set_facilities(instance, ids)
        return instance


class AvailabilityQuerySerializer(serializers.Serializer):
    """Query params for GET /rooms/?check_in=...&check_out=...&adults=...&kids=..."""
    check_in  = serializers.DateField(required=False)
    check_out = serializers.DateField(required=False)
    adults    = serializers.IntegerField(min_value=1, max_value=10, required=False, default=1)
    kids      = serializers.IntegerField(min_value=0, max_value=10, required=False, default=0)

    def validate(self, attrs):
        ci, co = attrs.get('check_in'), attrs.get('check_out')
        if ci and co and co <= ci:
            raise serializers.ValidationError('check_out must be after check_in.')
        return attrs


class PhysicalRoomSerializer(serializers.ModelSerializer):
    """Full physical room unit detail — used for read responses."""
    room_type_name = serializers.CharField(source='room_type.name', read_only=True)
    # Annotated at query time (see views); falls back gracefully if absent
    is_occupied    = serializers.SerializerMethodField()
    current_guest  = serializers.SerializerMethodField()

    class Meta:
        model  = PhysicalRoom
        fields = [
            'id', 'room_type', 'room_type_name',
            'room_number', 'floor', 'notes', 'status',
            'is_occupied', 'current_guest',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_is_occupied(self, obj) -> bool:
        # Use prefetched/annotated value when available to avoid extra queries
        if hasattr(obj, '_is_occupied'):
            return obj._is_occupied
        return obj.is_occupied_today

    def get_current_guest(self, obj) -> dict | None:
        """Return a minimal snapshot of the active booking's guest, if any."""
        from bookings.models import Booking
        from django.utils import timezone
        today = timezone.localdate()
        booking = (
            obj.assigned_bookings
            .filter(status='checked-in', check_in__lte=today, check_out__gt=today)
            .select_related()
            .first()
        )
        if not booking:
            return None
        return {
            'booking_id':        booking.id,
            'guest_name':        booking.guest_name,
            'confirmation_code': booking.confirmation_code,
            'check_in':          str(booking.check_in),
            'check_out':         str(booking.check_out),
        }


class PhysicalRoomWriteSerializer(serializers.ModelSerializer):
    """Used for admin create/update of physical room units."""
    class Meta:
        model  = PhysicalRoom
        fields = ['room_type', 'room_number', 'floor', 'notes', 'status']

    def validate_room_number(self, value):
        return value.strip()
