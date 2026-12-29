"""
Folio charge management views.
All staff-role checks use user.is_admin_staff so that front_office_manager,
manager, receptionist, admin, etc. are all permitted without listing roles manually.
"""
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from .models import Booking
from .folio_models import FolioCharge
from .folio_serializers import (
    FolioChargeSerializer,
    FolioChargeCreateSerializer,
    FolioSummarySerializer,
)

STAFF_FORBIDDEN = {'detail': 'Only hotel staff can manage folio charges.'}


class FolioChargeListCreateView(APIView):
    """
    GET  /api/v1/bookings/<booking_id>/folio/  — List all charges for a booking
    POST /api/v1/bookings/<booking_id>/folio/  — Add a new charge (staff only)
    """
    permission_classes = [IsAuthenticated]

    def _get_booking(self, booking_id, user):
        try:
            booking = Booking.objects.get(pk=booking_id)
        except Booking.DoesNotExist:
            return None
        # Guests may only see their own bookings
        if user.role == 'guest':
            if booking.guest != user and booking.guest_email != user.email:
                return None
        return booking

    def get(self, request, booking_id):
        booking = self._get_booking(booking_id, request.user)
        if not booking:
            return Response({'detail': 'Booking not found or access denied.'},
                            status=status.HTTP_404_NOT_FOUND)
        return Response(FolioSummarySerializer(booking).data)

    def post(self, request, booking_id):
        """Add a new folio charge — any hotel staff role is allowed."""
        if not request.user.is_admin_staff:
            return Response(STAFF_FORBIDDEN, status=status.HTTP_403_FORBIDDEN)

        data = request.data.copy()
        data['booking_id'] = booking_id          # always use the URL param

        serializer = FolioChargeCreateSerializer(
            data=data, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        charge = serializer.save()
        return Response(FolioChargeSerializer(charge).data,
                        status=status.HTTP_201_CREATED)


class FolioChargeDetailView(APIView):
    """
    GET    /api/v1/bookings/folio/<charge_id>/
    PATCH  /api/v1/bookings/folio/<charge_id>/
    DELETE /api/v1/bookings/folio/<charge_id>/
    """
    permission_classes = [IsAuthenticated]

    def _get_charge(self, charge_id, user):
        try:
            charge = FolioCharge.objects.select_related('booking').get(pk=charge_id)
        except FolioCharge.DoesNotExist:
            return None
        if user.role == 'guest':
            if charge.booking.guest != user and charge.booking.guest_email != user.email:
                return None
        return charge

    def get(self, request, charge_id):
        charge = self._get_charge(charge_id, request.user)
        if not charge:
            return Response({'detail': 'Charge not found or access denied.'},
                            status=status.HTTP_404_NOT_FOUND)
        return Response(FolioChargeSerializer(charge).data)

    def patch(self, request, charge_id):
        if not request.user.is_admin_staff:
            return Response(STAFF_FORBIDDEN, status=status.HTTP_403_FORBIDDEN)
        charge = self._get_charge(charge_id, request.user)
        if not charge:
            return Response({'detail': 'Charge not found.'},
                            status=status.HTTP_404_NOT_FOUND)
        serializer = FolioChargeSerializer(charge, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, charge_id):
        if not request.user.is_admin_staff:
            return Response(STAFF_FORBIDDEN, status=status.HTTP_403_FORBIDDEN)
        charge = self._get_charge(charge_id, request.user)
        if not charge:
            return Response({'detail': 'Charge not found.'},
                            status=status.HTTP_404_NOT_FOUND)
        charge.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class FolioClearView(APIView):
    """DELETE /api/v1/bookings/<booking_id>/folio/clear/ — Clear all charges."""
    permission_classes = [IsAuthenticated]

    def delete(self, request, booking_id):
        if not request.user.is_admin_staff:
            return Response(STAFF_FORBIDDEN, status=status.HTTP_403_FORBIDDEN)
        try:
            booking = Booking.objects.get(pk=booking_id)
        except Booking.DoesNotExist:
            return Response({'detail': 'Booking not found.'},
                            status=status.HTTP_404_NOT_FOUND)
        count = booking.folio_charges.count()
        booking.folio_charges.all().delete()
        return Response({'detail': f'Cleared {count} charge(s).', 'deleted_count': count})
