"""
Newsletter subscription and contact form API endpoints.
Contact messages are saved to DB and can be viewed in the Front Office panel,
sent via email, or forwarded to Telegram.
"""
from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import serializers as drf_serializers
from django.utils import timezone

from accounts.permissions import IsAdminStaff


class NewsletterSerializer(drf_serializers.Serializer):
    email = drf_serializers.EmailField()
    name  = drf_serializers.CharField(max_length=200, required=False, allow_blank=True, default='')


class ContactSerializer(drf_serializers.Serializer):
    name    = drf_serializers.CharField(max_length=200)
    email   = drf_serializers.EmailField()
    phone   = drf_serializers.CharField(max_length=30, required=False, allow_blank=True, default='')
    subject = drf_serializers.CharField(max_length=300)
    message = drf_serializers.CharField()


class NewsletterSubscribeView(APIView):
    """POST /api/v1/newsletter/subscribe/"""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = NewsletterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        from hotel_backend.email_service import send_newsletter_welcome
        sent = send_newsletter_welcome(data['email'], data.get('name', ''))

        return Response(
            {'detail': 'Subscribed successfully! Welcome email sent.' if sent
                       else 'Subscribed successfully!'},
            status=status.HTTP_201_CREATED,
        )


def _send_contact_telegram(msg_obj):
    """Send a contact message to Telegram using the configured bot."""
    try:
        from django.conf import settings
        from admin_operations.telegram_bot import TelegramBot

        # ── Resolve bot token ─────────────────────────────────────────
        # Priority: DB TelegramConfig → settings.TELEGRAM_BOT_TOKEN
        bot_token = ''
        try:
            from admin_operations.telegram_models import TelegramConfig
            config = TelegramConfig.get_config()
            if config.bot_enabled and config.bot_token:
                bot_token = config.bot_token
        except Exception:
            pass

        if not bot_token:
            bot_token = getattr(settings, 'TELEGRAM_BOT_TOKEN', '')

        if not bot_token:
            return False, 'No Telegram bot token configured'

        # ── Resolve chat ID ───────────────────────────────────────────
        # Priority: HOTEL_STAFF_TELEGRAM_CHAT_ID → TELEGRAM_ADMIN_CHAT_ID → TELEGRAM_CHAT_ID
        chat_id = (
            getattr(settings, 'HOTEL_STAFF_TELEGRAM_CHAT_ID', None)
            or getattr(settings, 'TELEGRAM_ADMIN_CHAT_ID', None)
            or getattr(settings, 'TELEGRAM_CHAT_ID', None)
        )
        if not chat_id:
            return False, 'No Telegram chat ID configured (set TELEGRAM_ADMIN_CHAT_ID in .env)'

        text = (
            f"📬 <b>New Contact Message</b>\n\n"
            f"👤 <b>Name:</b> {msg_obj.name}\n"
            f"📧 <b>Email:</b> {msg_obj.email}\n"
            f"📞 <b>Phone:</b> {msg_obj.phone or '—'}\n"
            f"📌 <b>Subject:</b> {msg_obj.subject}\n\n"
            f"💬 <b>Message:</b>\n{msg_obj.message}\n\n"
            f"🕐 {msg_obj.created_at.strftime('%d %b %Y %H:%M')}"
        )
        bot    = TelegramBot(bot_token)
        result = bot.send_message(str(chat_id), text)
        if result.get('success'):
            return True, 'Sent'
        return False, result.get('error', 'Unknown error')
    except Exception as exc:
        return False, str(exc)


class ContactFormView(APIView):
    """
    POST /api/v1/contact/
    1. Save to DB
    2. Fire email to staff  ─┐ both in parallel threads,
    3. Fire Telegram alert   ─┘ results saved back to DB
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # ── 1. Save to database immediately ─────────────────────────────
        from .contact_models import ContactMessage
        msg = ContactMessage.objects.create(
            name=data['name'],
            email=data['email'],
            phone=data.get('phone', ''),
            subject=data['subject'],
            message=data['message'],
        )

        # ── 2 & 3. Fire email + Telegram simultaneously in threads ──────
        import threading

        def _do_email():
            try:
                from hotel_backend.email_service import (
                    send_contact_acknowledgement,
                    send_contact_notification_to_staff,
                )
                # Guest acknowledgement
                send_contact_acknowledgement(
                    name=msg.name,
                    email=msg.email,
                    subject_line=msg.subject,
                    message=msg.message,
                )
                # Staff notification
                send_contact_notification_to_staff(
                    name=msg.name,
                    email=msg.email,
                    phone=msg.phone,
                    subject_line=msg.subject,
                    message=msg.message,
                )
                ContactMessage.objects.filter(pk=msg.pk).update(
                    email_sent=True, email_error=''
                )
            except Exception as exc:
                ContactMessage.objects.filter(pk=msg.pk).update(
                    email_sent=False, email_error=str(exc)[:500]
                )

        def _do_telegram():
            ok, err = _send_contact_telegram(msg)
            ContactMessage.objects.filter(pk=msg.pk).update(
                telegram_sent=ok,
                telegram_error='' if ok else err[:500],
            )

        threading.Thread(target=_do_email,    daemon=True).start()
        threading.Thread(target=_do_telegram, daemon=True).start()

        return Response(
            {'detail': 'Message received. We will respond within 24 hours.'},
            status=status.HTTP_201_CREATED,
        )


# ── Admin: list / detail / actions ───────────────────────────────────────────

class AdminContactListView(APIView):
    """GET /api/v1/contact/admin/ — list all contact messages (newest first)"""
    permission_classes = [IsAdminStaff]

    def get(self, request):
        from .contact_models import ContactMessage
        qs = ContactMessage.objects.order_by('-created_at')
        # Optional filter: ?status=new|read|replied
        s = request.query_params.get('status')
        if s:
            qs = qs.filter(status=s)
        data = [
            {
                'id':             m.id,
                'name':           m.name,
                'email':          m.email,
                'phone':          m.phone,
                'subject':        m.subject,
                'message':        m.message,
                'status':         m.status,
                'created_at':     m.created_at.isoformat(),
                'read_at':        m.read_at.isoformat() if m.read_at else None,
                'email_sent':     m.email_sent,
                'email_error':    m.email_error,
                'telegram_sent':  m.telegram_sent,
                'telegram_error': m.telegram_error,
            }
            for m in qs
        ]
        return Response({'count': len(data), 'results': data})


class AdminContactDetailView(APIView):
    """
    GET    /api/v1/contact/admin/<id>/  — detail + mark as read
    PATCH  /api/v1/contact/admin/<id>/  — update status
    DELETE /api/v1/contact/admin/<id>/  — delete
    """
    permission_classes = [IsAdminStaff]

    def _get(self, pk):
        from .contact_models import ContactMessage
        try:
            return ContactMessage.objects.get(pk=pk)
        except ContactMessage.DoesNotExist:
            return None

    def get(self, request, pk):
        msg = self._get(pk)
        if not msg:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        # Auto-mark as read
        if msg.status == 'new':
            msg.status = 'read'
            msg.read_at = timezone.now()
            msg.save()
        return Response({
            'id': msg.id, 'name': msg.name, 'email': msg.email,
            'phone': msg.phone, 'subject': msg.subject, 'message': msg.message,
            'status': msg.status, 'created_at': msg.created_at.isoformat(),
            'read_at': msg.read_at.isoformat() if msg.read_at else None,
        })

    def patch(self, request, pk):
        msg = self._get(pk)
        if not msg:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        if 'status' in request.data:
            msg.status = request.data['status']
            if msg.status == 'read' and not msg.read_at:
                msg.read_at = timezone.now()
            msg.save()
        return Response({'id': msg.id, 'status': msg.status})

    def delete(self, request, pk):
        msg = self._get(pk)
        if not msg:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        msg.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminContactSendEmailView(APIView):
    """POST /api/v1/contact/admin/<id>/send-email/ — send staff notification email"""
    permission_classes = [IsAdminStaff]

    def post(self, request, pk):
        from .contact_models import ContactMessage
        try:
            msg = ContactMessage.objects.get(pk=pk)
        except ContactMessage.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        try:
            from hotel_backend.email_service import send_contact_notification_to_staff
            send_contact_notification_to_staff(
                name=msg.name,
                email=msg.email,
                phone=msg.phone,
                subject_line=msg.subject,
                message=msg.message,
            )
            return Response({'detail': 'Email sent to staff successfully.'})
        except Exception as exc:
            return Response({'detail': f'Email failed: {exc}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AdminContactSendTelegramView(APIView):
    """POST /api/v1/contact/admin/<id>/send-telegram/ — forward to Telegram"""
    permission_classes = [IsAdminStaff]

    def post(self, request, pk):
        from .contact_models import ContactMessage
        try:
            msg = ContactMessage.objects.get(pk=pk)
        except ContactMessage.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        ok, err = _send_contact_telegram(msg)
        if ok:
            return Response({'detail': 'Message forwarded to Telegram successfully.'})
        return Response({'detail': f'Telegram failed: {err}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
