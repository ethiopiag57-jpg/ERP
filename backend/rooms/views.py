"""
Room views: public listing, detail, admin CRUD, availability check, facilities.
"""
from django.db.models import Q
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from accounts.permissions import IsAdminStaff
from bookings.models import Booking

from .models import Room, RoomImage, Facility, PhysicalRoom
from .serializers import (
    RoomSerializer,
    RoomListSerializer,
    RoomWriteSerializer,
    RoomImageSerializer,
    FacilitySerializer,
    AvailabilityQuerySerializer,
    PhysicalRoomSerializer,
    PhysicalRoomWriteSerializer,
)


# ── Public: List rooms (with optional capacity / availability filter) ──────────
class RoomListView(generics.ListAPIView):
    """
    GET /api/v1/rooms/
    Optional query params:
      ?adults=2&kids=1              filter by capacity (adults + kids ≤ max_person)
      ?check_in=YYYY-MM-DD          filter out rooms with overlapping bookings
      &check_out=YYYY-MM-DD
      ?min_price=100&max_price=500  price range
    """
    permission_classes = [permissions.AllowAny]
    serializer_class   = RoomListSerializer

    def get_queryset(self):
        qs = Room.objects.filter(is_available=True)

        # Capacity filter
        adults = int(self.request.query_params.get('adults', 1))
        kids   = int(self.request.query_params.get('kids', 0))
        total  = adults + kids
        if total > 0:
            qs = qs.filter(max_person__gte=total)

        # Availability filter — exclude rooms where all units are booked for the dates
        check_in  = self.request.query_params.get('check_in')
        check_out = self.request.query_params.get('check_out')
        if check_in and check_out:
            from django.db.models import Count
            # Get room IDs where overlap bookings >= room.quantity (fully booked)
            overlap_by_room = (
                Booking.objects
                .filter(
                    status__in=['pending', 'confirmed', 'checked-in'],
                    check_in__lt=check_out,
                    check_out__gt=check_in,
                )
                .values('room_id')
                .annotate(cnt=Count('id'))
            )
            # Collect IDs of fully-booked rooms
            fully_booked_ids = []
            room_qty = {r.id: r.quantity for r in qs}
            for row in overlap_by_room:
                rid = row['room_id']
                if rid in room_qty and row['cnt'] >= room_qty[rid]:
                    fully_booked_ids.append(rid)
            qs = qs.exclude(id__in=fully_booked_ids)

        # Price range
        min_price = self.request.query_params.get('min_price')
        max_price = self.request.query_params.get('max_price')
        if min_price:
            qs = qs.filter(price__gte=min_price)
        if max_price:
            qs = qs.filter(price__lte=max_price)

        return qs


# ── Public: Room detail ───────────────────────────────────────────────────────
class RoomDetailView(generics.RetrieveAPIView):
    """GET /api/v1/rooms/<id>/"""
    queryset           = Room.objects.prefetch_related('gallery', 'facilities__facility').all()
    serializer_class   = RoomSerializer
    permission_classes = [permissions.AllowAny]


# ── Public: Check availability for a specific room ───────────────────────────
class RoomAvailabilityView(APIView):
    """
    GET /api/v1/rooms/<id>/availability/?check_in=...&check_out=...
    Returns { available: bool, conflicting_dates: [...] }
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, pk):
        qs  = AvailabilityQuerySerializer(data=request.query_params)
        qs.is_valid(raise_exception=True)
        data = qs.validated_data

        ci, co = data.get('check_in'), data.get('check_out')
        if not ci or not co:
            return Response({'available': True, 'conflicting_dates': []})

        conflicts = Booking.objects.filter(
            room_id=pk,
            status__in=['pending', 'confirmed', 'checked-in'],
        ).filter(
            Q(check_in__lt=co) & Q(check_out__gt=ci)
        )

        try:
            room = Room.objects.get(pk=pk)
            available = conflicts.count() < room.quantity
        except Room.DoesNotExist:
            available = False

        return Response({
            'available': available,
            'conflicting_dates': [
                {'check_in': str(b.check_in), 'check_out': str(b.check_out)}
                for b in conflicts
            ],
        })


# ── Admin: List ALL rooms (incl. unavailable) ─────────────────────────────────
class AdminRoomListView(generics.ListAPIView):
    """GET /api/v1/rooms/admin/  — returns all rooms including unavailable."""
    queryset           = Room.objects.prefetch_related('gallery', 'facilities__facility').all()
    serializer_class   = RoomSerializer
    permission_classes = [IsAdminStaff]
    pagination_class   = None   # return plain array, not paginated envelope


# ── Admin: Create room ────────────────────────────────────────────────────────
class AdminRoomCreateView(generics.CreateAPIView):
    """POST /api/v1/rooms/admin/create/"""
    serializer_class   = RoomWriteSerializer
    permission_classes = [IsAdminStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        room = serializer.save()
        return Response(RoomSerializer(room, context={'request': request}).data, status=status.HTTP_201_CREATED)


# ── Admin: Update / Delete room ───────────────────────────────────────────────
class AdminRoomDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/v1/rooms/admin/<id>/"""
    queryset           = Room.objects.all()
    permission_classes = [IsAdminStaff]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def get_serializer_class(self):
        if self.request.method in ('PATCH', 'PUT'):
            return RoomWriteSerializer
        return RoomSerializer

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        response = super().update(request, *args, **kwargs)
        # Return full serialized room with request context so image URLs are absolute
        room = self.get_object()
        return Response(RoomSerializer(room, context={'request': request}).data)


# ── Admin: Gallery images ─────────────────────────────────────────────────────
class AdminRoomGalleryView(APIView):
    """
    POST   /api/v1/rooms/admin/<id>/gallery/   — upload one gallery image
    """
    permission_classes = [IsAdminStaff]
    parser_classes     = [MultiPartParser, FormParser]

    def post(self, request, pk):
        try:
            room = Room.objects.get(pk=pk)
        except Room.DoesNotExist:
            return Response({'detail': 'Room not found.'}, status=status.HTTP_404_NOT_FOUND)

        files = request.FILES.getlist('images')
        if not files:
            file = request.FILES.get('image')
            if not file:
                return Response({'detail': 'No image file provided.'}, status=status.HTTP_400_BAD_REQUEST)
            files = [file]

        created = []
        for f in files:
            order = RoomImage.objects.filter(room=room).count()
            img   = RoomImage.objects.create(room=room, image=f, order=order)
            created.append(RoomImageSerializer(img, context={'request': request}).data)

        return Response(created, status=status.HTTP_201_CREATED)


class AdminRoomGalleryDeleteView(APIView):
    """DELETE /api/v1/rooms/admin/gallery/<image_id>/"""
    permission_classes = [IsAdminStaff]

    def delete(self, request, image_id):
        try:
            img = RoomImage.objects.get(pk=image_id)
        except RoomImage.DoesNotExist:
            return Response({'detail': 'Image not found.'}, status=status.HTTP_404_NOT_FOUND)
        img.image.delete(save=False)   # delete file from storage
        img.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── Facilities: list + create ─────────────────────────────────────────────────
class FacilityListView(generics.ListCreateAPIView):
    """
    GET  /api/v1/rooms/facilities/   – public
    POST /api/v1/rooms/facilities/   – admin only
    """
    queryset         = Facility.objects.all()
    serializer_class = FacilitySerializer
    pagination_class = None   # return plain array, no envelope

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminStaff()]
        return [permissions.AllowAny()]


class FacilityDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/v1/rooms/facilities/<id>/   – public
    PATCH  /api/v1/rooms/facilities/<id>/   – admin only
    DELETE /api/v1/rooms/facilities/<id>/   – admin only
    """
    queryset         = Facility.objects.all()
    serializer_class = FacilitySerializer

    def get_permissions(self):
        if self.request.method in ('PATCH', 'PUT', 'DELETE'):
            return [IsAdminStaff()]
        return [permissions.AllowAny()]


# ── Admin: Physical room units ────────────────────────────────────────────────

class AdminPhysicalRoomListView(APIView):
    """
    GET  /api/v1/rooms/admin/units/
         ?room_type_id=<id>   filter by category
         ?status=available    filter by status
         ?floor=<n>           filter by floor
    POST /api/v1/rooms/admin/units/
         Create a new physical room unit.
    """
    permission_classes = [IsAdminStaff]

    def get(self, request):
        qs = PhysicalRoom.objects.select_related('room_type').prefetch_related('assigned_bookings')
        room_type_id = request.query_params.get('room_type_id')
        unit_status  = request.query_params.get('status')
        floor        = request.query_params.get('floor')
        if room_type_id:
            qs = qs.filter(room_type_id=room_type_id)
        if unit_status:
            qs = qs.filter(status=unit_status)
        if floor:
            qs = qs.filter(floor=floor)
        return Response(PhysicalRoomSerializer(qs, many=True, context={'request': request}).data)

    def post(self, request):
        ser = PhysicalRoomWriteSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        unit = ser.save()
        return Response(
            PhysicalRoomSerializer(unit, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class AdminPhysicalRoomDetailView(APIView):
    """
    GET    /api/v1/rooms/admin/units/<id>/
    PATCH  /api/v1/rooms/admin/units/<id>/
    DELETE /api/v1/rooms/admin/units/<id>/
    """
    permission_classes = [IsAdminStaff]

    def _get(self, pk):
        try:
            return PhysicalRoom.objects.select_related('room_type').get(pk=pk)
        except PhysicalRoom.DoesNotExist:
            return None

    def get(self, request, pk):
        unit = self._get(pk)
        if not unit:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(PhysicalRoomSerializer(unit, context={'request': request}).data)

    def patch(self, request, pk):
        unit = self._get(pk)
        if not unit:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        ser = PhysicalRoomWriteSerializer(unit, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        unit = ser.save()
        return Response(PhysicalRoomSerializer(unit, context={'request': request}).data)

    def delete(self, request, pk):
        unit = self._get(pk)
        if not unit:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        # Safety check — don't delete a unit while a guest is checked in
        if unit.is_occupied_today:
            return Response(
                {'detail': 'Cannot delete a unit with an active checked-in guest.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        unit.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminAvailableUnitsView(APIView):
    """
    GET /api/v1/rooms/admin/units/available/?room_type_id=<id>&check_in=<date>&check_out=<date>
    Returns units of a room type that are free for a given stay period.
    Used by Front Office to pick a unit when checking in.
    """
    permission_classes = [IsAdminStaff]

    def get(self, request):
        from django.utils import timezone
        room_type_id = request.query_params.get('room_type_id')
        check_in     = request.query_params.get('check_in')
        check_out    = request.query_params.get('check_out')

        if not room_type_id:
            return Response({'detail': 'room_type_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        qs = PhysicalRoom.objects.filter(
            room_type_id=room_type_id,
            status='available',
        )

        if check_in and check_out:
            # Exclude units that are already assigned to an overlapping checked-in booking
            busy_ids = (
                Booking.objects
                .filter(
                    status='checked-in',
                    check_in__lt=check_out,
                    check_out__gt=check_in,
                    assigned_unit__isnull=False,
                    assigned_unit__room_type_id=room_type_id,
                )
                .values_list('assigned_unit_id', flat=True)
            )
            qs = qs.exclude(id__in=busy_ids)

        return Response(PhysicalRoomSerializer(qs, many=True, context={'request': request}).data)


class AdminAssignUnitView(APIView):
    """
    POST /api/v1/bookings/admin/<booking_id>/assign-unit/
    Body: { "unit_id": <int> }   or   {} to auto-assign the first available unit.

    Assigns (or reassigns) a physical room unit to a booking.
    Typically called at check-in.
    """
    permission_classes = [IsAdminStaff]

    def post(self, request, booking_id):
        try:
            booking = Booking.objects.select_related('room').get(pk=booking_id)
        except Booking.DoesNotExist:
            return Response({'detail': 'Booking not found.'}, status=status.HTTP_404_NOT_FOUND)

        unit_id = request.data.get('unit_id')

        if unit_id:
            # Manual assignment
            try:
                unit = PhysicalRoom.objects.get(pk=unit_id, room_type=booking.room)
            except PhysicalRoom.DoesNotExist:
                return Response(
                    {'detail': 'Unit not found or does not belong to this room type.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            # Auto-assign: first available unit of this room type not currently busy
            busy_ids = (
                Booking.objects
                .filter(
                    status='checked-in',
                    assigned_unit__isnull=False,
                    assigned_unit__room_type=booking.room,
                    check_in__lt=booking.check_out,
                    check_out__gt=booking.check_in,
                )
                .exclude(pk=booking.pk)
                .values_list('assigned_unit_id', flat=True)
            )
            unit = (
                PhysicalRoom.objects
                .filter(room_type=booking.room, status='available')
                .exclude(id__in=busy_ids)
                .order_by('room_number')
                .first()
            )
            if not unit:
                return Response(
                    {'detail': 'No available physical unit found for this room type.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        booking.assigned_unit = unit
        booking.save(update_fields=['assigned_unit'])

        from bookings.serializers import BookingSerializer
        return Response(BookingSerializer(booking).data)
