"""
Notification Center API — admin only.
  GET  /api/v1/notifications/          list all logs (newest first)
  GET  /api/v1/notifications/settings/ get/set quiet-hours config
  POST /api/v1/notifications/settings/ save quiet-hours config
  POST /api/v1/notifications/test/     send a test notification
  DELETE /api/v1/notifications/<id>/   delete a log entry
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from django.conf import settings as django_settings

from accounts.permissions import IsAdminStaff


class NotificationLogListView(APIView):
    """GET /api/v1/notifications/ — list all notification logs"""
    permission_classes = [IsAdminStaff]

    def get(self, request):
        from .notification_models import NotificationLog
        qs = NotificationLog.objects.all()[:200]
        # Optional filter
        event = request.query_params.get('event')
        if event:
            qs = NotificationLog.objects.filter(event_type=event)[:200]

        data = [
            {
                'id':             n.id,
                'event_type':     n.event_type,
                'title':          n.title,
                'body':           n.body,
                'channel':        n.channel,
                'email_sent':     n.email_sent,
                'email_error':    n.email_error,
                'telegram_sent':  n.telegram_sent,
                'telegram_error': n.telegram_error,
                'suppressed':     n.suppressed,
                'created_at':     n.created_at.isoformat(),
            }
            for n in qs
        ]
        unread = sum(1 for d in data if not d['email_sent'] and not d['telegram_sent'] and not d['suppressed'])
        return Response({'count': len(data), 'unread': unread, 'results': data})

    def delete(self, request):
        """DELETE all logs"""
        from .notification_models import NotificationLog
        NotificationLog.objects.all().delete()
        return Response({'detail': 'All logs cleared.'})


class NotificationLogDetailView(APIView):
    """DELETE /api/v1/notifications/<id>/"""
    permission_classes = [IsAdminStaff]

    def delete(self, request, pk):
        from .notification_models import NotificationLog
        try:
            NotificationLog.objects.get(pk=pk).delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except NotificationLog.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=404)


class NotificationSettingsView(APIView):
    """GET/POST /api/v1/notifications/settings/"""
    permission_classes = [IsAdminStaff]

    def get(self, request):
        return Response({
            'quiet_mode':         getattr(django_settings, 'NOTIFY_QUIET_MODE',         False),
            'quiet_hours_start':  getattr(django_settings, 'NOTIFY_QUIET_HOURS_START',   22),
            'quiet_hours_end':    getattr(django_settings, 'NOTIFY_QUIET_HOURS_END',     7),
            'telegram_enabled':   bool(getattr(django_settings, 'TELEGRAM_BOT_TOKEN',    '')),
            'email_enabled':      bool(getattr(django_settings, 'HOTEL_STAFF_EMAIL',     '')),
            'admin_chat_id':      getattr(django_settings, 'TELEGRAM_ADMIN_CHAT_ID',     ''),
            'staff_email':        getattr(django_settings, 'HOTEL_STAFF_EMAIL',          ''),
        })

    def post(self, request):
        """Save quiet-hours settings to .env file."""
        import os
        quiet_mode  = bool(request.data.get('quiet_mode',        False))
        start       = int(request.data.get('quiet_hours_start',  22))
        end         = int(request.data.get('quiet_hours_end',    7))

        # Update in-memory
        django_settings.NOTIFY_QUIET_MODE        = quiet_mode
        django_settings.NOTIFY_QUIET_HOURS_START = start
        django_settings.NOTIFY_QUIET_HOURS_END   = end

        # Persist to .env
        env_path = os.path.join(django_settings.BASE_DIR, '.env')
        try:
            if os.path.exists(env_path):
                with open(env_path, 'r') as f:
                    lines = f.readlines()
                keys = {
                    'NOTIFY_QUIET_MODE':        str(quiet_mode),
                    'NOTIFY_QUIET_HOURS_START': str(start),
                    'NOTIFY_QUIET_HOURS_END':   str(end),
                }
                new_lines = []
                found = {k: False for k in keys}
                for line in lines:
                    matched = False
                    for k in keys:
                        if line.startswith(k + '='):
                            new_lines.append(f'{k}={keys[k]}\n')
                            found[k] = True
                            matched = True
                            break
                    if not matched:
                        new_lines.append(line)
                for k, v in keys.items():
                    if not found[k]:
                        new_lines.append(f'{k}={v}\n')
                with open(env_path, 'w') as f:
                    f.writelines(new_lines)
        except Exception as exc:
            return Response({'detail': f'Settings saved in memory but could not persist to .env: {exc}'})

        return Response({
            'detail': 'Settings saved.',
            'quiet_mode':        quiet_mode,
            'quiet_hours_start': start,
            'quiet_hours_end':   end,
        })


class NotificationTestView(APIView):
    """POST /api/v1/notifications/test/ — send a test notification"""
    permission_classes = [IsAdminStaff]

    def post(self, request):
        try:
            from hotel_backend.notify import notify_custom
            notify_custom(
                title='🧪 Test Notification',
                body='This is a test notification from the Bloom Addis Hotel admin panel. Email + Telegram are working!',
                urgent=True,
            )
            return Response({'detail': 'Test notification sent (email + Telegram).'})
        except Exception as exc:
            return Response({'detail': str(exc)}, status=500)
