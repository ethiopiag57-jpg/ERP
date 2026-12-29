"""
Booking views:
  - Guests  : create booking, list own bookings, cancel own booking
  - Public  : retrieve by confirmation code
  - Admin   : full CRUD, status updates, analytics dashboard
"""
from django.db.models import Count, Sum, Q
from django.utils import timezone
from rest_framework import generics, status, permissions
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminStaff, IsGuestOwnerOrAdminStaff
from .models import Booking
from .serializers import (
    BookingSerializer,
    BookingCreateSerializer,
    BookingSummarySerializer,
    BookingStatusUpdateSerializer,
    AdminBookingCreateSerializer,
    BookingChargeUpdateSerializer,
)


# ── Standard paginator for admin booking list ─────────────────────────────────
class BookingPagePagination(PageNumberPagination):
    page_size            = 20
    page_size_query_param = 'page_size'
    max_page_size        = 200


# ── Create booking (authenticated or anonymous) ───────────────────────────────
class BookingCreateView(APIView):
    """
    POST /api/v1/bookings/
    Any user (authenticated or not) can create a booking.
    If authenticated as a guest, the booking is linked to their account.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        data = request.data.copy()
        serializer = BookingCreateSerializer(data=data)
        serializer.is_valid(raise_exception=True)

        # Attach authenticated guest automatically
        guest = None
        if request.user.is_authenticated and request.user.role == 'guest':
            guest = request.user

        booking = serializer.save(guest=guest)

        # ── Send confirmation emails (non-blocking — log errors only) ──────
        from hotel_backend.email_service import (
            send_booking_confirmation,
            send_booking_notification_to_staff,
        )
        send_booking_confirmation(booking)
        send_booking_notification_to_staff(booking)

        # ── Notify staff via Email + Telegram ─────────────────────────────
        try:
            from hotel_backend.notify import notify_new_booking
            notify_new_booking(booking)
        except Exception:
            pass

        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


# ── Retrieve by confirmation code (public) ────────────────────────────────────
class BookingByCodeView(APIView):
    """GET /api/v1/bookings/confirm/<code>/"""
    permission_classes = [permissions.AllowAny]

    def get(self, request, code):
        try:
            booking = Booking.objects.get(confirmation_code=code)
        except Booking.DoesNotExist:
            return Response({'detail': 'Booking not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(BookingSerializer(booking).data)


from django.db.models import Q

# ── Guest: my bookings ────────────────────────────────────────────────────────
class GuestBookingListView(generics.ListAPIView):
    """
    GET /api/v1/bookings/my/  — returns all bookings for the logged-in guest.
    Matches by guest FK **and** by guest_email so that bookings created while
    the guest was not logged in (guest=None) still appear here.
    Also backfills the guest FK on any unlinked bookings that match by email.
    """
    serializer_class   = BookingSummarySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        # Backfill: link any email-matched bookings that have no guest FK yet
        Booking.objects.filter(
            guest__isnull=True,
            guest_email__iexact=user.email,
        ).update(guest=user)
        return Booking.objects.filter(
            Q(guest=user) | Q(guest_email__iexact=user.email)
        ).order_by('-created_at')


# ── Guest: cancel own booking ─────────────────────────────────────────────────
class GuestCancelBookingView(APIView):
    """POST /api/v1/bookings/<id>/cancel/"""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            booking = Booking.objects.get(
                Q(pk=pk) & (Q(guest=request.user) | Q(guest_email__iexact=request.user.email))
            )
        except Booking.DoesNotExist:
            return Response({'detail': 'Booking not found.'}, status=status.HTTP_404_NOT_FOUND)

        if booking.status in ('cancelled', 'checked-out'):
            return Response(
                {'detail': f'Cannot cancel a booking with status "{booking.status}".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = 'cancelled'
        if booking.payment_status == 'paid':
            booking.payment_status = 'refunded'
        booking.save()

        # Notify guest of cancellation + refund status
        from hotel_backend.email_service import send_cancellation_email
        send_cancellation_email(booking)

        return Response(BookingSerializer(booking).data)


# ── Admin: list all bookings ──────────────────────────────────────────────────
class AdminBookingListView(generics.ListAPIView):
    """
    GET /api/v1/bookings/admin/
    Filters:
      ?status=           exact booking status
      ?payment_status=   exact payment status
      ?guest_email=      icontains search on email
      ?guest_name=       icontains search on name
      ?room_id=          exact room id
      ?search=           searches confirmation_code, guest_name, guest_email, guest_phone, room_name
      ?check_in_from=    YYYY-MM-DD — check_in >= value
      ?check_in_to=      YYYY-MM-DD — check_in <= value
      ?ordering=         field (prefix - for descending, e.g. -created_at, total_price)
      ?page=             page number (default 1)
      ?page_size=        results per page (default 20, max 200)
    """
    serializer_class   = BookingSummarySerializer
    permission_classes = [IsAdminStaff]
    pagination_class   = BookingPagePagination

    ALLOWED_ORDERINGS = {
        'created_at', '-created_at',
        'check_in',   '-check_in',
        'check_out',  '-check_out',
        'total_price','-total_price',
        'nights',     '-nights',
        'guest_name', '-guest_name',
        'status',     '-status',
    }

    def get_queryset(self):
        from datetime import date
        from django.db.models import Exists, OuterRef
        from .folio_models import FolioCharge

        qs = Booking.objects.select_related('room', 'guest', 'assigned_unit').order_by('-created_at')
        p  = self.request.query_params

        # ── Exact filters ──
        if p.get('status'):
            qs = qs.filter(status=p['status'])
        if p.get('payment_status'):
            qs = qs.filter(payment_status=p['payment_status'])
        if p.get('room_id'):
            qs = qs.filter(room_id=p['room_id'])

        # ── Dedicated room name / room number filter ──
        room_search = p.get('room_search', '').strip()
        if room_search:
            qs = qs.filter(
                Q(room_name__icontains=room_search)
                | Q(assigned_unit__room_number__icontains=room_search)
            )

        # ── Legacy single-field search ──
        if p.get('guest_email'):
            qs = qs.filter(guest_email__icontains=p['guest_email'])
        if p.get('guest_name'):
            qs = qs.filter(guest_name__icontains=p['guest_name'])

        # ── Universal search — confirmation_code, name, email, phone, room_name, notes, unit ──
        search = p.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(confirmation_code__icontains=search)
                | Q(guest_name__icontains=search)
                | Q(guest_email__icontains=search)
                | Q(guest_phone__icontains=search)
                | Q(room_name__icontains=search)
                | Q(special_requests__icontains=search)
                | Q(assigned_unit__room_number__icontains=search)
            )

        # ── Check-in date range ──
        if p.get('check_in_from'):
            qs = qs.filter(check_in__gte=p['check_in_from'])
        if p.get('check_in_to'):
            qs = qs.filter(check_in__lte=p['check_in_to'])

        # ── Check-out date range ──
        if p.get('check_out_from'):
            qs = qs.filter(check_out__gte=p['check_out_from'])
        if p.get('check_out_to'):
            qs = qs.filter(check_out__lte=p['check_out_to'])

        # ── Booked / created date range ──
        if p.get('booked_from'):
            qs = qs.filter(created_at__date__gte=p['booked_from'])
        if p.get('booked_to'):
            qs = qs.filter(created_at__date__lte=p['booked_to'])

        # ── Price range ──
        if p.get('min_price'):
            try:
                qs = qs.filter(total_price__gte=p['min_price'])
            except Exception:
                pass
        if p.get('max_price'):
            try:
                qs = qs.filter(total_price__lte=p['max_price'])
            except Exception:
                pass

        # ── Stay length (nights) ──
        if p.get('min_nights'):
            try:
                qs = qs.filter(nights__gte=int(p['min_nights']))
            except ValueError:
                pass
        if p.get('max_nights'):
            try:
                qs = qs.filter(nights__lte=int(p['max_nights']))
            except ValueError:
                pass

        # ── Party size ──
        if p.get('min_adults'):
            try:
                qs = qs.filter(adults__gte=int(p['min_adults']))
            except ValueError:
                pass
        if p.get('has_kids') == 'true':
            qs = qs.filter(kids__gt=0)
        elif p.get('has_kids') == 'false':
            qs = qs.filter(kids=0)

        # ── Extra folio charges filter ──
        if p.get('has_folio') in ('true', 'false'):
            has_charge_sq = FolioCharge.objects.filter(booking_id=OuterRef('pk'))
            qs = qs.annotate(_has_folio=Exists(has_charge_sq)).filter(
                _has_folio=(p['has_folio'] == 'true')
            )

        # ── Overdue checkout filter (checked-in past check_out date) ──
        if p.get('overdue') == 'true':
            qs = qs.filter(status='checked-in', check_out__lt=date.today())

        # ── Booking type / tag filter (matches structured notes/tags) ──
        booking_type = p.get('booking_type', '').strip()
        if booking_type:
            qs = qs.filter(special_requests__icontains=booking_type)

        # ── Ordering ──
        ordering = p.get('ordering', '-created_at')
        if ordering in self.ALLOWED_ORDERINGS:
            qs = qs.order_by(ordering)

        return qs


# ── Admin: retrieve / update / delete a booking ───────────────────────────────
class AdminBookingDetailView(APIView):
    """
    GET    /api/v1/bookings/admin/<id>/
    PATCH  /api/v1/bookings/admin/<id>/   – update status / payment_status
    DELETE /api/v1/bookings/admin/<id>/   – hard delete
    """
    permission_classes = [IsAdminStaff]

    def _get_booking(self, pk):
        try:
            return Booking.objects.get(pk=pk)
        except Booking.DoesNotExist:
            return None

    def get(self, request, pk):
        booking = self._get_booking(pk)
        if not booking:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(BookingSerializer(booking).data)

    def patch(self, request, pk):
        booking = self._get_booking(pk)
        if not booking:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = BookingStatusUpdateSerializer(
            data=request.data,
            context={'current_status': booking.status},   # enables transition guard
        )
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        old_payment = booking.payment_status
        old_status  = booking.status

        if 'status' in data:
            booking.status = data['status']
        if 'payment_status' in data:
            booking.payment_status = data['payment_status']
        if 'special_requests' in data:
            booking.special_requests = data['special_requests']
        booking.save()

        # ── Email triggers on status change ─────────────────────────────
        from hotel_backend.email_service import (
            send_payment_notification,
            send_cancellation_email,
            send_booking_confirmation,
        )
        # Payment status changed → always notify guest (paid / unpaid / refunded)
        if 'payment_status' in data and data['payment_status'] != old_payment:
            send_payment_notification(booking)

        # Booking confirmed by admin → send confirmation email to guest
        if 'status' in data and data['status'] == 'confirmed' and old_status == 'pending':
            send_booking_confirmation(booking)

        # Booking cancelled by admin → notify guest
        if 'status' in data and data['status'] == 'cancelled' and old_status != 'cancelled':
            send_cancellation_email(booking)

        # ── Telegram + Email staff notifications on status change ────────
        try:
            from hotel_backend.notify import (
                notify_booking_cancelled, notify_checkin, notify_checkout
            )
            new_status = data.get('status', '')
            if new_status == 'cancelled' and old_status != 'cancelled':
                notify_booking_cancelled(booking)
            elif new_status == 'checked-in' and old_status != 'checked-in':
                notify_checkin(booking)
            elif new_status == 'checked-out' and old_status != 'checked-out':
                notify_checkout(booking)
        except Exception:
            pass

        return Response(BookingSerializer(booking).data)

    def delete(self, request, pk):
        booking = self._get_booking(pk)
        if not booking:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        booking.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── Admin: Dashboard stats ────────────────────────────────────────────────────
class AdminDashboardView(APIView):
    """
    GET /api/v1/bookings/admin/dashboard/
    Returns key metrics for the admin dashboard.
    """
    permission_classes = [IsAdminStaff]

    def get(self, request):
        qs = Booking.objects.all()
        today = timezone.now().date()

        # Totals
        total_bookings  = qs.count()
        total_revenue   = qs.filter(payment_status='paid').aggregate(
            total=Sum('total_price'))['total'] or 0

        # By status
        status_counts = {
            item['status']: item['count']
            for item in qs.values('status').annotate(count=Count('id'))
        }

        # Today's activity — include all statuses the front desk can still act on
        arrivals_today   = qs.filter(
            check_in=today,
            status__in=['confirmed', 'pending'],
        ).count()
        departures_today = qs.filter(
            check_out=today,
            status__in=['confirmed', 'checked-in'],
        ).count()

        # Currently in-house (all bookings currently checked-in)
        in_house = qs.filter(status='checked-in').count()

        # Pending (need attention)
        pending = qs.filter(status='pending').count()

        # Recent bookings (last 5)
        recent = BookingSummarySerializer(qs.order_by('-created_at')[:5], many=True).data

        return Response({
            'total_bookings':   total_bookings,
            'total_revenue':    float(total_revenue),
            'status_breakdown': status_counts,
            'arrivals_today':   arrivals_today,
            'departures_today': departures_today,
            'in_house':         in_house,
            'pending':          pending,
            'recent_bookings':  recent,
        })


# ── Admin: Create booking on behalf of a guest ────────────────────────────────
class AdminBookingCreateView(APIView):
    """
    POST /api/v1/bookings/admin/create/
    Admin creates a booking — bypasses past-date restriction, supports price override.
    """
    permission_classes = [IsAdminStaff]

    def post(self, request):
        serializer = AdminBookingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = serializer.save()

        unit_id = request.data.get('assigned_unit_id')
        if unit_id:
            from rooms.models import PhysicalRoom
            unit = PhysicalRoom.objects.filter(pk=unit_id).first()
            if unit:
                booking.assigned_unit = unit
                booking.save(update_fields=['assigned_unit'])
                if booking.status == 'checked-in':
                    unit.status = 'occupied'
                    unit.save(update_fields=['status'])

        from hotel_backend.email_service import (
            send_booking_confirmation,
            send_booking_notification_to_staff,
        )
        send_booking_confirmation(booking)
        send_booking_notification_to_staff(booking)

        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


# ── Admin: Update room charge on a booking ────────────────────────────────────
class AdminBookingChargeView(APIView):
    """
    PATCH /api/v1/bookings/admin/<id>/charges/
    Updates price_per_night and recalculates total_price (tax inclusive).
    """
    permission_classes = [IsAdminStaff]

    def patch(self, request, pk):
        try:
            booking = Booking.objects.get(pk=pk)
        except Booking.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = BookingChargeUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        from decimal import Decimal
        rate     = data['price_per_night']
        tax_rate = data.get('tax_rate', Decimal('0.15'))
        subtotal = rate * booking.nights
        total    = round(subtotal * (1 + tax_rate), 2)

        booking.price_per_night = rate
        booking.total_price     = total
        booking.save()

        return Response(BookingSerializer(booking).data)


# ── Admin: Guest search for booking creation ──────────────────────────────────
class AdminGuestSearchView(APIView):
    """
    GET /api/v1/bookings/admin/guests/?q=<search>
    Returns matching guest accounts for admin booking form autocomplete.
    """
    permission_classes = [IsAdminStaff]

    def get(self, request):
        from django.contrib.auth import get_user_model
        User = get_user_model()
        q = request.query_params.get('q', '').strip()
        qs = User.objects.filter(role='guest')
        if q:
            qs = qs.filter(
                Q(name__icontains=q) | Q(email__icontains=q) |
                Q(phone__icontains=q) | Q(nationality__icontains=q)
            )
        results = list(qs.order_by('-created_at').values('id', 'name', 'email', 'phone', 'nationality', 'created_at')[:15])
        seen_emails = {r['email'].lower() for r in results if r.get('email')}

        # Also include matching guests / companies from past bookings (e.g. walk-ins & corporate)
        b_qs = Booking.objects.all()
        if q:
            b_qs = b_qs.filter(
                Q(guest_name__icontains=q) | Q(guest_email__icontains=q) |
                Q(guest_phone__icontains=q) | Q(special_requests__icontains=q)
            )
        for b in b_qs.order_by('-created_at')[:20]:
            em = (b.guest_email or '').lower()
            if em and em not in seen_emails:
                seen_emails.add(em)
                results.append({
                    'id':          b.guest_id or 0,
                    'name':        b.guest_name,
                    'email':       b.guest_email,
                    'phone':       b.guest_phone or '',
                    'nationality': '',
                    'created_at':  b.created_at.isoformat() if b.created_at else '',
                })
        return Response(results[:20])


# ── Admin: Guest booking history ──────────────────────────────────────────────
class AdminGuestBookingHistoryView(APIView):
    """
    GET /api/v1/bookings/admin/guests/<guest_id>/bookings/
    Returns all bookings for a specific guest account.
    """
    permission_classes = [IsAdminStaff]

    def get(self, request, guest_id):
        qs = Booking.objects.filter(
            Q(guest_id=guest_id) | Q(guest_email=request.query_params.get('email', ''))
        ).order_by('-created_at')
        return Response(BookingSummarySerializer(qs, many=True).data)
