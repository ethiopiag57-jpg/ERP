"""
Stripe Hosted Checkout integration for international card payments
(Visa, Mastercard, American Express, Apple Pay, Google Pay, 3D Secure).

Required Render environment variables:
  STRIPE_SECRET_KEY      = sk_test_... or sk_live_...
  STRIPE_WEBHOOK_SECRET  = whsec_... (optional, recommended for webhook verification)
  FRONTEND_URL           = https://erp-pi-nine-99.vercel.app
"""
from django.conf import settings
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Booking
from .serializers import BookingSerializer


def _get_stripe():
    try:
        import stripe  # type: ignore
    except ImportError:
        return None, Response(
            {
                'detail': 'Stripe SDK is not installed on the server yet.',
                'code': 'stripe_sdk_missing',
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    secret = getattr(settings, 'STRIPE_SECRET_KEY', '').strip()
    if not secret:
        return None, Response(
            {
                'detail': (
                    'Online card payment is not configured yet. '
                    'Add STRIPE_SECRET_KEY to your Render backend environment variables '
                    'or choose Pay on Arrival.'
                ),
                'code': 'stripe_not_configured',
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    stripe.api_key = secret
    return stripe, None


def _mark_booking_paid(booking: Booking) -> Booking:
    changed = False
    if booking.payment_status != 'paid':
        booking.payment_status = 'paid'
        changed = True
    if booking.status == 'pending':
        booking.status = 'confirmed'
        changed = True
    if changed:
        booking.save(update_fields=['payment_status', 'status'])
    return booking


class StripeCreateCheckoutSessionView(APIView):
    """
    POST /api/v1/bookings/stripe/create-checkout-session/
    Body: { booking_id, confirmation_code, return_origin? }
    Returns: { checkout_url, session_id }
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        stripe, err = _get_stripe()
        if err is not None:
            return err

        booking_id = request.data.get('booking_id')
        code = (request.data.get('confirmation_code') or '').strip()

        booking = None
        if booking_id:
            booking = Booking.objects.filter(pk=booking_id).first()
        if not booking and code:
            booking = Booking.objects.filter(confirmation_code__iexact=code).first()
        if not booking:
            return Response(
                {'detail': 'Booking not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Require matching confirmation code for anonymous callers
        if not request.user.is_authenticated:
            if not code or booking.confirmation_code.lower() != code.lower():
                return Response(
                    {'detail': 'Invalid confirmation code for this booking.'},
                    status=status.HTTP_403_FORBIDDEN,
                )

        if booking.payment_status == 'paid':
            return Response(
                {'detail': 'This booking is already paid.', 'already_paid': True},
                status=status.HTTP_400_BAD_REQUEST,
            )

        amount_cents = int(round(float(booking.total_price) * 100))
        if amount_cents < 50:
            return Response(
                {'detail': 'Booking total must be at least $0.50 USD for card payment.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Safe return URL origin
        origin = (request.data.get('return_origin') or '').strip().rstrip('/')
        if not (origin.startswith('https://') or origin.startswith('http://localhost') or origin.startswith('http://127.0.0.1')):
            origin = getattr(settings, 'FRONTEND_URL', 'https://erp-pi-nine-99.vercel.app').rstrip('/')

        room_id = booking.room_id or 1
        success_url = (
            f'{origin}/book/{room_id}'
            f'?stripe_session_id={{CHECKOUT_SESSION_ID}}'
            f'&booking_code={booking.confirmation_code}'
        )
        cancel_url = (
            f'{origin}/book/{room_id}'
            f'?stripe_cancelled=1&booking_code={booking.confirmation_code}'
        )

        try:
            session = stripe.checkout.Session.create(
                mode='payment',
                customer_email=booking.guest_email or None,
                payment_method_types=['card'],
                line_items=[
                    {
                        'quantity': 1,
                        'price_data': {
                            'currency': 'usd',
                            'unit_amount': amount_cents,
                            'product_data': {
                                'name': f'{booking.room_name} — Bloom Addis Hotel',
                                'description': (
                                    f'Stay: {booking.check_in} to {booking.check_out} '
                                    f'({booking.nights} night{"s" if booking.nights != 1 else ""}) · '
                                    f'Ref: {booking.confirmation_code}'
                                ),
                            },
                        },
                    }
                ],
                metadata={
                    'booking_id': str(booking.id),
                    'confirmation_code': booking.confirmation_code,
                },
                success_url=success_url,
                cancel_url=cancel_url,
            )
            return Response(
                {
                    'checkout_url': session.url,
                    'session_id': session.id,
                },
                status=status.HTTP_200_OK,
            )
        except Exception as exc:
            return Response(
                {'detail': f'Could not start Stripe checkout: {str(exc)}'},
                status=status.HTTP_502_BAD_GATEWAY,
            )


class StripeVerifySessionView(APIView):
    """
    POST /api/v1/bookings/stripe/verify-session/
    Body: { session_id, confirmation_code? }
    Verifies Checkout Session status directly with Stripe and marks booking paid.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        stripe, err = _get_stripe()
        if err is not None:
            return err

        session_id = (request.data.get('session_id') or '').strip()
        if not session_id:
            return Response(
                {'detail': 'session_id is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            session = stripe.checkout.Session.retrieve(session_id)
        except Exception as exc:
            return Response(
                {'detail': f'Could not verify Stripe session: {str(exc)}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        meta = getattr(session, 'metadata', {}) or {}
        booking_id = meta.get('booking_id')
        code = meta.get('confirmation_code') or (request.data.get('confirmation_code') or '').strip()

        booking = None
        if booking_id:
            booking = Booking.objects.filter(pk=booking_id).first()
        if not booking and code:
            booking = Booking.objects.filter(confirmation_code__iexact=code).first()
        if not booking:
            return Response(
                {'detail': 'Booking linked to this payment session was not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        paid = getattr(session, 'payment_status', '') == 'paid'
        if paid:
            _mark_booking_paid(booking)

        return Response(
            {
                'paid': paid,
                'payment_status': getattr(session, 'payment_status', 'unpaid'),
                'booking': BookingSerializer(booking).data,
            },
            status=status.HTTP_200_OK,
        )


@method_decorator(csrf_exempt, name='dispatch')
class StripeWebhookView(APIView):
    """
    POST /api/v1/bookings/stripe/webhook/
    Handles asynchronous checkout.session.completed events from Stripe.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        stripe, err = _get_stripe()
        if err is not None:
            return err

        payload = request.body
        sig_header = request.META.get('HTTP_STRIPE_SIGNATURE', '')
        webhook_secret = getattr(settings, 'STRIPE_WEBHOOK_SECRET', '').strip()

        try:
            if webhook_secret:
                event = stripe.Webhook.construct_event(payload, sig_header, webhook_secret)
            else:
                import json
                event = json.loads(payload.decode('utf-8'))
        except Exception as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        event_type = event.get('type') if isinstance(event, dict) else getattr(event, 'type', '')
        if event_type == 'checkout.session.completed':
            data_obj = (event.get('data', {}) or {}).get('object', {}) if isinstance(event, dict) else event.data.object
            meta = data_obj.get('metadata', {}) or {}
            booking_id = meta.get('booking_id')
            code = meta.get('confirmation_code')
            booking = Booking.objects.filter(pk=booking_id).first() if booking_id else None
            if not booking and code:
                booking = Booking.objects.filter(confirmation_code__iexact=code).first()
            if booking and data_obj.get('payment_status') == 'paid':
                _mark_booking_paid(booking)

        return Response({'received': True}, status=status.HTTP_200_OK)
