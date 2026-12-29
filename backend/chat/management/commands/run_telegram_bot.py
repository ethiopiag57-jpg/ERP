"""
management/commands/run_telegram_bot.py
========================================
Long-polling Telegram bot for Bloom Addis Hotel Live Chat.

Features:
  - All guest messages from ALL users forwarded to admin Telegram
  - Replying to a message sends ONLY to that specific guest
  - After replying → bot sends "✅ REPLIED" confirmation so you track handled chats
  - /all    → shows latest message from every active user
  - /status → shows counts
  - /sessions → lists all open sessions
  - /reply <prefix> <msg> → reply without using Telegram Reply button
  - Unreplied sessions are prefixed with 🔴, already-replied with 🟡
"""
import time
import logging
import re
import signal
import sys

from django.core.management.base import BaseCommand
from django.conf import settings

import requests

logger = logging.getLogger(__name__)

TOKEN = ''
BASE  = ''


# ── Telegram API helpers ──────────────────────────────────────────────────────

def _api(method: str, **kwargs) -> dict:
    try:
        r = requests.get(f"{BASE}/{method}", params=kwargs, timeout=(15, 60))
        return r.json()
    except Exception as e:
        logger.warning("Telegram API error [%s]: %s", method, e)
        return {}


def _send(chat_id, text: str, parse_mode='HTML') -> dict:
    try:
        r = requests.post(f"{BASE}/sendMessage", json={
            'chat_id':    chat_id,
            'text':       text,
            'parse_mode': parse_mode,
        }, timeout=(15, 30))
        return r.json()
    except Exception as e:
        logger.warning("sendMessage failed: %s", e)
        return {}


# ── Session ID extraction ─────────────────────────────────────────────────────

def _extract_session_prefix(text: str) -> str:
    """Extract the 8-char session prefix from a forwarded message.
    Tries multiple patterns — [SID:xxx] is most reliable (survives HTML stripping).
    """
    # Primary: [SID:xxxxxxxx] — embedded in every forwarded message
    m = re.search(r'\[SID:([A-Za-z0-9\-]{8})\]', text)
    if m:
        return m.group(1)
    # Fallback: 🔑 emoji followed by 8-char code
    m = re.search(r'\U0001F511\s*([A-Za-z0-9\-]{8})', text)
    if m:
        return m.group(1)
    # Legacy pattern
    m = re.search(r'\[session[:\s]+([A-Za-z0-9\-]{8,36})\]', text, re.IGNORECASE)
    if m:
        return m.group(1)
    return ''


# ── Persist admin chat_id ─────────────────────────────────────────────────────

def _save_admin_chat_id(chat_id: str):
    import os
    settings.TELEGRAM_ADMIN_CHAT_ID = str(chat_id)
    env_path = os.path.join(settings.BASE_DIR, '.env')
    try:
        if os.path.exists(env_path):
            with open(env_path, 'r') as f:
                lines = f.readlines()
            new_lines, found = [], False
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
            print(f"[BOT] Admin chat_id {chat_id} saved to .env")
    except Exception as e:
        print(f"[BOT] Could not save chat_id to .env: {e}")


# ── Build forwarded message body ──────────────────────────────────────────────

def _build_guest_body(session, msg_text: str, already_replied: bool = False) -> str:
    """
    Build the Telegram message body for a guest message.
    🔴 = new / unreplied   🟡 = session already has a staff reply
    The [SID:xxxxxxxx] marker is the key for routing replies back correctly.
    """
    sid    = session.session_id[:8]
    status = '🟡 <b>Follow-up</b>' if already_replied else '🔴 <b>New Message</b>'
    return (
        f"💬 {status}\n"
        f"━━━━━━━━━━━━━━━━━━━━\n"
        f"👤 <b>{session.guest_name}</b>\n"
        f"🔑 <code>{sid}</code>  [SID:{sid}]\n\n"
        f"{msg_text}\n\n"
        f"<i>↩ Reply to this message to respond to {session.guest_name}.</i>"
    )


# ── Forward pending guest messages to Telegram ────────────────────────────────

def _process_pending_forwards():
    """
    Forward all DB messages flagged pending_telegram_forward=True.
    Each guest session gets its own message so you can reply individually.
    Shows 🔴 for new sessions, 🟡 for sessions you already replied to.
    """
    from chat.models import ChatMessage

    admin_id = str(getattr(settings, 'TELEGRAM_ADMIN_CHAT_ID', '') or '').strip()
    if not admin_id:
        return

    pending = ChatMessage.objects.filter(
        pending_telegram_forward=True,
        from_type__in=['guest', 'staff'],
    ).select_related('session')[:20]

    for msg in pending:
        session = msg.session

        if msg.from_type == 'guest':
            # Check if staff has ever replied to this session
            already_replied = session.messages.filter(is_staff_reply=True).exists()
            body = _build_guest_body(session, msg.text, already_replied)
        else:
            # Staff replied via website — echo to Telegram for visibility
            sid = session.session_id[:8]
            body = (
                f"✅ <b>Staff replied on website</b>\n"
                f"👨‍💼 <b>{msg.sender_name}</b>  [SID:{sid}]\n\n"
                f"<i>→ {session.guest_name}:</i>  {msg.text}"
            )

        result = _send(admin_id, body)
        if result.get('ok'):
            msg.pending_telegram_forward = False
            msg.save(update_fields=['pending_telegram_forward'])
            print(f"[BOT] → Telegram: [{session.guest_name}] {msg.text[:50]}")
        else:
            print(f"[BOT] Forward failed: {result.get('description', '?')}")


# ── Handle incoming Telegram updates ─────────────────────────────────────────

def _handle_update(update: dict):
    from chat.models import ChatSession, ChatMessage

    msg = update.get('message') or update.get('edited_message')
    if not msg:
        return

    text = msg.get('text', '').strip()
    if not text:
        return

    chat        = msg.get('chat', {})
    chat_id     = str(chat.get('id', ''))
    sender      = msg.get('from', {})
    sender_name = sender.get('first_name', 'Staff')
    if sender.get('last_name'):
        sender_name += f" {sender['last_name']}"
    msg_id = msg.get('message_id')

    # ── /start ────────────────────────────────────────────────────────────────
    if text.startswith('/start'):
        _save_admin_chat_id(chat_id)
        _send(chat_id, (
            "🏨 <b>Bloom Addis Hotel — Live Chat</b>\n\n"
            "✅ Guest messages will appear here.\n"
            "🔴 = new unreplied session\n"
            "🟡 = session you already replied to\n\n"
            "<b>To reply:</b> use the <b>Reply</b> button on any message.\n\n"
            "<b>Commands:</b>\n"
            "/status   — session counts\n"
            "/sessions — list all open chats\n"
            "/all      — resend latest message from ALL active users\n"
            "/reply &lt;prefix&gt; &lt;msg&gt; — reply without Reply button\n\n"
            f"Your Chat ID: <code>{chat_id}</code>"
        ))
        print(f"[BOT] Admin {sender_name} started bot. chat_id={chat_id}")
        return

    # ── /status ───────────────────────────────────────────────────────────────
    if text.startswith('/status'):
        open_sessions = ChatSession.objects.filter(is_open=True).count()
        unreplied = 0
        for s in ChatSession.objects.filter(is_open=True):
            if not s.messages.filter(is_staff_reply=True).exists():
                unreplied += 1
        total_unread = ChatMessage.objects.filter(
            is_read=False, from_type='guest'
        ).count()
        _send(chat_id, (
            f"📊 <b>Live Chat Status</b>\n\n"
            f"🟢 Open sessions: <b>{open_sessions}</b>\n"
            f"🔴 Not yet replied: <b>{unreplied}</b>\n"
            f"📬 Unread messages: <b>{total_unread}</b>\n\n"
            f"<i>/all to see all active users</i>"
        ))
        return

    # ── /sessions ────────────────────────────────────────────────────────────
    if text.startswith('/sessions'):
        sessions = ChatSession.objects.filter(is_open=True).order_by('-id')[:15]
        if not sessions:
            _send(chat_id, "📭 No open sessions.")
            return
        lines = ["📋 <b>Open Sessions:</b>\n"]
        for s in sessions:
            replied = s.messages.filter(is_staff_reply=True).exists()
            icon    = '🟡' if replied else '🔴'
            last    = s.messages.filter(from_type='guest').order_by('-id').first()
            lines.append(
                f"{icon} <b>{s.guest_name}</b>  <code>{s.session_id[:8]}</code>\n"
                f"   {last.text[:60] if last else '(no messages)'}…"
            )
        _send(chat_id, '\n'.join(lines))
        return

    # ── /all — resend latest message from every active user ───────────────────
    if text.startswith('/all'):
        sessions = ChatSession.objects.filter(is_open=True).order_by('-id')[:20]
        if not sessions:
            _send(chat_id, "📭 No open sessions.")
            return
        sent = 0
        for s in sessions:
            last_guest = s.messages.filter(from_type='guest').order_by('-id').first()
            if not last_guest:
                continue
            already_replied = s.messages.filter(is_staff_reply=True).exists()
            body = _build_guest_body(s, last_guest.text, already_replied)
            _send(chat_id, body)
            sent += 1
        _send(chat_id, f"📨 Sent {sent} session summaries.  🔴=needs reply  🟡=already replied")
        return

    # ── /reply <prefix> <message> — reply without using Reply button ──────────
    if text.startswith('/reply '):
        parts = text.split(' ', 2)
        if len(parts) < 3:
            _send(chat_id, "Usage: /reply &lt;session_prefix&gt; &lt;your message&gt;")
            return
        prefix     = parts[1].strip()
        reply_text = parts[2].strip()
        try:
            session = ChatSession.objects.get(session_id__startswith=prefix, is_open=True)
        except ChatSession.DoesNotExist:
            _send(chat_id, f"⚠️ Session <code>{prefix}</code> not found or closed.")
            return
        except ChatSession.MultipleObjectsReturned:
            session = ChatSession.objects.filter(
                session_id__startswith=prefix, is_open=True
            ).first()

        ChatMessage.objects.create(
            session=session,
            from_type='staff',
            sender_name=sender_name,
            text=reply_text,
            is_staff_reply=True,
        )
        _send(chat_id, f"✅ <b>Reply sent to {session.guest_name}</b> [SID:{session.session_id[:8]}]")
        print(f"[BOT] /reply → {session.guest_name}: {reply_text[:60]}")
        return

    # ── Reply to a forwarded message (Telegram Reply button) ─────────────────
    reply_to = msg.get('reply_to_message')
    if not reply_to:
        _send(chat_id, (
            "💡 <b>Commands:</b>\n"
            "/all      — see all active users\n"
            "/sessions — list open chats\n"
            "/status   — counts\n"
            "/reply &lt;prefix&gt; &lt;msg&gt; — reply to a session\n\n"
            "<b>To reply to a guest:</b> tap <b>Reply</b> on their message."
        ))
        return

    original_text  = reply_to.get('text', '')
    session_prefix = _extract_session_prefix(original_text)

    if not session_prefix:
        _send(chat_id, "⚠️ Could not find session ID. Use /all to get fresh message cards.")
        return

    # Deduplicate
    if ChatMessage.objects.filter(telegram_message_id=msg_id).exists():
        return

    # Find session
    try:
        session = ChatSession.objects.get(
            session_id__startswith=session_prefix,
            is_open=True,
        )
    except ChatSession.DoesNotExist:
        _send(chat_id, f"⚠️ Session <code>{session_prefix}</code> not found or closed.")
        return
    except ChatSession.MultipleObjectsReturned:
        session = ChatSession.objects.filter(
            session_id__startswith=session_prefix, is_open=True
        ).first()

    # Save the reply — ONLY to this specific session
    ChatMessage.objects.create(
        session=session,
        from_type='staff',
        sender_name=sender_name,
        text=text,
        is_staff_reply=True,
        telegram_message_id=msg_id,
    )

    # Confirm to admin — show it's only going to this specific user
    _send(chat_id, (
        f"✅ <b>Reply sent to {session.guest_name}</b>\n"
        f"🔑 Session: <code>{session.session_id[:8]}</code>\n"
        f"<i>Only this guest received your message. Other sessions unaffected.</i>"
    ))
    print(f"[BOT] Reply from {sender_name} → {session.guest_name}: {text[:60]}")


# ── Django management command ─────────────────────────────────────────────────

class Command(BaseCommand):
    help = 'Run Telegram bot in long-polling mode (no webhook needed)'

    def add_arguments(self, parser):
        parser.add_argument('--interval', type=float, default=1.0,
                            help='Polling interval in seconds (default: 1.0)')

    def handle(self, *args, **options):
        global TOKEN, BASE

        TOKEN = getattr(settings, 'TELEGRAM_BOT_TOKEN', '')
        if not TOKEN:
            print('ERROR: TELEGRAM_BOT_TOKEN not set.')
            sys.exit(1)

        BASE     = f"https://api.telegram.org/bot{TOKEN}"
        interval = options['interval']

        # Clear any webhook so polling works
        requests.post(f"{BASE}/deleteWebhook", json={'drop_pending_updates': False}, timeout=15)
        print('BOT: Webhook cleared - running in polling mode')

        # Verify bot identity
        me = _api('getMe')
        if not me.get('ok'):
            self.stderr.write('ERROR: Invalid bot token or Telegram unreachable.')
            sys.exit(1)

        bot = me['result']
        print(
            f"BOT: Connected as {bot['first_name']} (@{bot['username']})\n"
            f"     Polling every {interval}s  |  Press CTRL+C to stop\n"
            f"     Open Telegram -> search @{bot['username']} -> send /start"
        )

        def _stop(sig, frame):
            print('\n[BOT] Stopped.')
            sys.exit(0)
        signal.signal(signal.SIGINT,  _stop)
        signal.signal(signal.SIGTERM, _stop)

        offset = 0
        while True:
            try:
                data    = _api('getUpdates', offset=offset, timeout=25, limit=10)
                updates = data.get('result', [])
                for update in updates:
                    _handle_update(update)
                    offset = update['update_id'] + 1
                # Forward any pending guest messages to Telegram
                _process_pending_forwards()
            except Exception as e:
                logger.error("Polling error: %s", e)
                time.sleep(5)
                continue
            time.sleep(interval)
