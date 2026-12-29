"""
chat/views.py
=============
REST API for the website live-chat ↔ Telegram integration.

Endpoints (all under /api/v1/chat/):
  POST   send/                — guest sends a message
  GET    messages/            — frontend polls for new messages
  POST   staff-reply/         — admin console sends a staff reply
  POST   webhook/telegram/    — Telegram webhook (receives group replies)
  POST   webhook/set/         — register webhook URL with Telegram
  GET    webhook/info/        — current webhook status
  POST   session/close/       — close a chat session
  GET    sessions/            — admin: list all open sessions
"""

import json
import logging
import threading
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.conf import settings

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions

from .models import ChatSession, ChatMessage
from .telegram_bridge import (
    forward_guest_message,
    notify_admin_of_staff_reply,
    set_webhook,
    delete_webhook,
    get_webhook_info,
)
from .bot_replies import get_bot_reply   # auto-reply knowledge base

logger = logging.getLogger(__name__)


# ── helpers ───────────────────────────────────────────────────────────────────

def _save_admin_chat_id(chat_id: str):
    """
    Persist the admin's Telegram chat_id so it survives server restarts.
    Writes to .env file and updates Django settings in-memory.
    """
    import os
    # Update in-memory so current process uses it immediately
    settings.TELEGRAM_ADMIN_CHAT_ID = chat_id
    # Try to persist to .env file
    env_path = os.path.join(settings.BASE_DIR, '.env')
    try:
        if os.path.exists(env_path):
            with open(env_path, 'r') as f:
                lines = f.readlines()
            new_lines = []
            found = False
            for line in lines:
                if line.startswith('TELEGRAM_ADMIN_CHAT_ID='):
                    new_lines.append(f'TELEGRAM_ADMIN_CHAT_ID={chat_id}\n')
                    found = True
                else:
                    new_lines.append(line)
            if not found:
                new_lines.append(f'TELEGRAM_ADMIN_CHAT_ID={chat_id}\n')
            with open(env_path, 'w') as f:
                f.writelines(new_lines)
            logger.info("TELEGRAM_ADMIN_CHAT_ID=%s saved to .env", chat_id)
    except Exception as e:
        logger.warning("Could not persist chat_id to .env: %s", e)


# ── helpers ───────────────────────────────────────────────────────────────────

def _session_data(session: ChatSession) -> dict:
    return {
        'id':           session.session_id,
        'guestName':    session.guest_name,
        'guestEmail':   session.guest_email,
        'startedAt':    session.started_at.strftime('%H:%M'),
        'isOpen':       session.is_open,
        'lastMessage':  session.messages.last().text if session.messages.exists() else '',
        'unreadCount':  session.messages.filter(is_read=False, from_type='guest').count(),
    }


def _message_data(msg: ChatMessage) -> dict:
    return {
        'id':           str(msg.id),
        'sessionId':    msg.session.session_id,
        'from':         msg.from_type,
        'senderName':   msg.sender_name,
        'text':         msg.text,
        'time':         msg.timestamp.strftime('%H:%M'),
        'read':         msg.is_read,
        'isStaffReply': msg.is_staff_reply,
    }


def _bot_reply_async(session_id: str, guest_text: str):
    """Send a bot auto-reply after 1.5 s in a background thread."""
    import time
    time.sleep(1.5)
    try:
        session = ChatSession.objects.get(session_id=session_id)
        # Don't reply if staff already responded after the guest message
        last = session.messages.last()
        if last and last.is_staff_reply:
            return
        reply = get_bot_reply(guest_text)
        ChatMessage.objects.create(
            session=session,
            from_type='bot',
            sender_name='Concierge Bot',
            text=reply,
            is_staff_reply=False,
        )
    except ChatSession.DoesNotExist:
        pass


# ── Guest sends a message ─────────────────────────────────────────────────────

class ChatSendView(APIView):
    """
    POST /api/v1/chat/send/
    Body: { session_id, guest_name, text, guest_email? }
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        data       = request.data
        session_id = data.get('session_id', '').strip()
        guest_name = data.get('guest_name', 'Guest').strip() or 'Guest'
        text       = data.get('text', '').strip()
        email      = data.get('guest_email', '').strip()

        if not session_id or not text:
            return Response(
                {'detail': 'session_id and text are required'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Get or create session
        session, _ = ChatSession.objects.get_or_create(
            session_id=session_id,
            defaults={'guest_name': guest_name, 'guest_email': email},
        )
        # Update name / email if provided
        updated = False
        if guest_name != 'Guest' and session.guest_name != guest_name:
            session.guest_name = guest_name
            updated = True
        if email and session.guest_email != email:
            session.guest_email = email
            updated = True
        if updated:
            session.save(update_fields=['guest_name', 'guest_email'])

        # Save message — mark it for Telegram forwarding by the bot process
        # Backend does NOT auto-reply — the frontend bot handles instant replies.
        # Backend only: saves to DB + forwards to Telegram for human staff.
        msg = ChatMessage.objects.create(
            session=session,
            from_type='guest',
            sender_name=session.guest_name,
            text=text,
            pending_telegram_forward=True,
        )

        # Schedule bot auto-reply ONLY as fallback (for API-only clients, not web widget)
        # Web widget handles bot reply instantly in frontend
        threading.Thread(
            target=_bot_reply_async,
            args=(session_id, text),
            daemon=True,
        ).start()

        return Response(_message_data(msg), status=status.HTTP_201_CREATED)


# ── Frontend polls for messages ───────────────────────────────────────────────

class ChatMessagesView(APIView):
    """
    GET /api/v1/chat/messages/?session=<session_id>&after=<iso_timestamp>
    Returns all messages for the session, optionally filtered by timestamp.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        session_id = request.query_params.get('session', '').strip()
        after      = request.query_params.get('after', '')

        if not session_id:
            return Response({'detail': 'session param required'}, status=400)

        try:
            session = ChatSession.objects.get(session_id=session_id)
        except ChatSession.DoesNotExist:
            return Response({'messages': [], 'isOpen': True})

        qs = session.messages.all()
        if after:
            try:
                from django.utils.dateparse import parse_datetime
                dt = parse_datetime(after)
                if dt:
                    qs = qs.filter(timestamp__gt=dt)
            except Exception:
                pass

        # Frontend handles bot replies instantly — only return staff replies
        # to avoid the backend bot reply duplicating the frontend bot reply.
        # Pass ?all=true to get everything (used by admin console).
        if request.query_params.get('all') != 'true':
            qs = qs.filter(from_type='staff')

        return Response({
            'messages': [_message_data(m) for m in qs],
            'isOpen':   session.is_open,
            'guestName': session.guest_name,
        })


# ── Admin polls all sessions ──────────────────────────────────────────────────

class ChatSessionsView(APIView):
    """
    GET /api/v1/chat/sessions/
    Admin: list all sessions with latest message.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        sessions = ChatSession.objects.prefetch_related('messages').all()
        return Response({
            'sessions': [_session_data(s) for s in sessions],
        })


# ── Admin: get full message history for one session ───────────────────────────

class ChatSessionDetailView(APIView):
    """
    GET /api/v1/chat/sessions/<session_id>/messages/
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, session_id):
        try:
            session = ChatSession.objects.get(session_id=session_id)
        except ChatSession.DoesNotExist:
            return Response({'detail': 'Not found'}, status=404)

        msgs = session.messages.all()
        # Mark all as read
        session.messages.filter(is_read=False).update(is_read=True)

        return Response({
            'session':  _session_data(session),
            'messages': [_message_data(m) for m in msgs],
        })


# ── Staff reply from admin console ────────────────────────────────────────────

class ChatStaffReplyView(APIView):
    """
    POST /api/v1/chat/staff-reply/
    Body: { session_id, text, staff_name }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        session_id = request.data.get('session_id', '').strip()
        text       = request.data.get('text', '').strip()
        staff_name = request.data.get('staff_name', 'Staff').strip() or 'Staff'

        if not session_id or not text:
            return Response({'detail': 'session_id and text required'}, status=400)

        try:
            session = ChatSession.objects.get(session_id=session_id)
        except ChatSession.DoesNotExist:
            return Response({'detail': 'Session not found'}, status=404)

        msg = ChatMessage.objects.create(
            session=session,
            from_type='staff',
            sender_name=staff_name,
            text=text,
            is_staff_reply=True,
            is_read=True,
        )

        # Echo to Telegram so you see the full conversation in your inbox
        threading.Thread(
            target=notify_admin_of_staff_reply,
            args=(session_id, staff_name, text),
            daemon=True,
        ).start()

        return Response(_message_data(msg), status=201)


# ── Close session ─────────────────────────────────────────────────────────────

class ChatCloseSessionView(APIView):
    """
    POST /api/v1/chat/session/close/
    Body: { session_id }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        session_id = request.data.get('session_id', '').strip()
        try:
            session = ChatSession.objects.get(session_id=session_id)
            session.is_open = False
            session.save(update_fields=['is_open'])
            return Response({'detail': 'Session closed'})
        except ChatSession.DoesNotExist:
            return Response({'detail': 'Not found'}, status=404)


# ── Telegram Webhook ──────────────────────────────────────────────────────────

@method_decorator(csrf_exempt, name='dispatch')
class TelegramWebhookView(APIView):
    """
    POST /api/v1/chat/webhook/telegram/
    Telegram calls this when you send or reply to any message.

    Simple direct-message flow (no group needed):
    - Admin sends /start  → bot saves your chat_id in settings & sends welcome
    - Guest sends message → bot forwards to admin's private Telegram
    - Admin REPLIES to that forwarded message → webhook delivers reply to website guest
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        try:
            body = json.loads(request.body)
        except json.JSONDecodeError:
            return Response({'ok': True})

        message = body.get('message') or body.get('edited_message')
        if not message:
            return Response({'ok': True})

        text = message.get('text', '').strip()
        if not text:
            return Response({'ok': True})

        msg_id    = message.get('message_id')
        sender    = message.get('from', {})
        chat      = message.get('chat', {})
        chat_id   = str(chat.get('id', ''))
        sender_name = sender.get('first_name', 'Staff')
        if sender.get('last_name'):
            sender_name += f" {sender['last_name']}"

        # ── /start command — save admin chat_id and send welcome ──────────────
        if text.startswith('/start'):
            from .telegram_bridge import send_welcome_to_admin
            send_welcome_to_admin(chat_id)
            # Auto-save the admin chat_id to settings cache so messages start flowing
            _save_admin_chat_id(chat_id)
            logger.info("Admin started bot — chat_id=%s saved", chat_id)
            return Response({'ok': True})

        # ── Only process REPLIES (so normal messages to bot don't create noise) ─
        reply_to = message.get('reply_to_message')
        if not reply_to:
            # Not a reply — if it's from the admin, ignore gracefully
            return Response({'ok': True})

        # Extract the session_id from the replied-to message
        original_text = reply_to.get('text', '')
        session_id_prefix = _extract_session_id(original_text)
        if not session_id_prefix:
            return Response({'ok': True})

        # Deduplicate
        if ChatMessage.objects.filter(telegram_message_id=msg_id).exists():
            return Response({'ok': True})

        # Find the open session
        try:
            session = ChatSession.objects.get(
                session_id__startswith=session_id_prefix,
                is_open=True,
            )
        except ChatSession.DoesNotExist:
            logger.warning("No open session for prefix: %s", session_id_prefix)
            return Response({'ok': True})
        except ChatSession.MultipleObjectsReturned:
            session = ChatSession.objects.filter(
                session_id__startswith=session_id_prefix, is_open=True
            ).first()

        # Save as staff reply
        ChatMessage.objects.create(
            session=session,
            from_type='staff',
            sender_name=sender_name,
            text=text,
            is_staff_reply=True,
            telegram_message_id=msg_id,
        )
        logger.info("Telegram reply saved for session %s from %s", session.session_id[:8], sender_name)
        return Response({'ok': True})


def _extract_session_id(text: str) -> str:
    """
    Pull the 8-char session prefix from forwarded message text.
    Original format: '🔑 <code>XXXXXXXX</code>'  (HTML, but Telegram
    strips tags in plain text, so we get '🔑 XXXXXXXX').
    """
    import re
    # Match: 🔑 followed by optional whitespace then 8 hex/alphanum chars
    m = re.search(r'[\U0001F511]\s*([A-Za-z0-9\-]{8})', text)
    if m:
        return m.group(1)
    # Fallback: look for [session: XXXXXXXX] pattern
    m2 = re.search(r'\[session[:\s]+([A-Za-z0-9\-]{8,36})\]', text, re.IGNORECASE)
    if m2:
        return m2.group(1)
    return ''


# ── Webhook management (admin) ────────────────────────────────────────────────

class TelegramWebhookManageView(APIView):
    """
    POST /api/v1/chat/webhook/set/    — register webhook
    DELETE /api/v1/chat/webhook/set/  — remove webhook
    GET    /api/v1/chat/webhook/info/ — current status
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        url = request.data.get('url', '').strip()
        if not url:
            return Response({'detail': 'url is required'}, status=400)
        webhook_url = url.rstrip('/') + '/api/v1/chat/webhook/telegram/'
        result = set_webhook(webhook_url)
        return Response(result)

    def delete(self, request):
        return Response(delete_webhook())


class TelegramWebhookInfoView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(get_webhook_info())
