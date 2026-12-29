"""
chat/telegram_bridge.py — Simple Direct-Message Bridge
=======================================================

NO GROUP NEEDED. Works like this:

  Guest writes on website
      ↓
  Message appears in YOUR Telegram (private chat with the bot)
      ↓
  You reply to the bot message
      ↓
  Reply shows instantly on the website

Setup (one time only):
  1. Open Telegram → search @Bloom_Hotell_bot → click Start
  2. The bot will store your chat_id automatically on the first /start
  3. Set TELEGRAM_ADMIN_CHAT_ID = your personal Telegram user_id  in .env
     (get it by sending /start to @userinfobot or checking getUpdates)
  4. Register the webhook once from Admin → Settings → Messaging

How replies are matched back to sessions:
  The bot sends each guest message with a session tag:
    "🔑 session-prefix"
  You REPLY to that message in Telegram.
  The webhook reads the session tag from the replied-to message
  and delivers your reply to the correct guest on the website.

Required env vars:
  TELEGRAM_BOT_TOKEN       = 8836004522:AAG2nJvnr-IyoMiImj8xk0mIkcGqdACjIcE
  TELEGRAM_ADMIN_CHAT_ID   = your personal telegram user id (number)
                             (run get_my_telegram_id.py to find it)
"""

import requests
import logging
from django.conf import settings

logger = logging.getLogger(__name__)


# ── low-level helper ──────────────────────────────────────────────────────────

def _api(method: str, use_get=False, **kwargs) -> dict:
    """Call Telegram Bot API. Returns parsed JSON or {} on failure."""
    token = getattr(settings, 'TELEGRAM_BOT_TOKEN', '')
    if not token:
        logger.warning("TELEGRAM_BOT_TOKEN not set — skipping.")
        return {}
    url = f"https://api.telegram.org/bot{token}/{method}"
    try:
        if use_get:
            resp = requests.get(url, params=kwargs, timeout=10)
        else:
            resp = requests.post(url, json=kwargs, timeout=10)
        data = resp.json()
        if not data.get('ok'):
            logger.warning("Telegram API [%s] error: %s", method, data.get('description', ''))
        return data
    except Exception as exc:
        logger.error("Telegram request [%s] failed: %s", method, exc)
        return {}


def _admin_chat_id() -> str:
    """Return the admin's personal Telegram user ID from settings/env."""
    return str(getattr(settings, 'TELEGRAM_ADMIN_CHAT_ID', '') or '').strip()


# ── public API ────────────────────────────────────────────────────────────────

def forward_guest_message(session_id: str, guest_name: str, text: str) -> bool:
    """
    Send the guest's website message directly to the admin's Telegram inbox.
    The admin sees it as a personal message from the bot.
    Reply to the message in Telegram → reply goes back to the website guest.
    """
    chat_id = _admin_chat_id()
    if not chat_id:
        logger.warning("TELEGRAM_ADMIN_CHAT_ID not set — message not forwarded.")
        return False

    body = (
        f"💬 <b>New Guest Message</b>\n"
        f"━━━━━━━━━━━━━━━━━━━━\n"
        f"👤 <b>Guest:</b> {guest_name}\n"
        f"🔑 <code>{session_id[:8]}</code>\n\n"
        f"<b>{text}</b>\n\n"
        f"<i>↩ Reply to this message to respond on the website.</i>"
    )

    result = _api('sendMessage', chat_id=chat_id, text=body, parse_mode='HTML')
    return bool(result.get('ok'))


def notify_admin_of_staff_reply(session_id: str, staff_name: str, text: str) -> bool:
    """
    Echo a staff reply (made from the website admin console) back to Telegram.
    Keeps your Telegram inbox in sync so you see the full conversation.
    """
    chat_id = _admin_chat_id()
    if not chat_id:
        return False

    body = (
        f"✅ <b>Staff replied on website</b>\n"
        f"👨‍💼 <b>{staff_name}</b>  |  🔑 <code>{session_id[:8]}</code>\n\n"
        f"{text}"
    )
    result = _api('sendMessage', chat_id=chat_id, text=body, parse_mode='HTML')
    return bool(result.get('ok'))


def set_webhook(webhook_url: str) -> dict:
    """Register the webhook URL with Telegram."""
    return _api('setWebhook', url=webhook_url)


def delete_webhook() -> dict:
    """Remove the registered webhook."""
    return _api('deleteWebhook')


def get_webhook_info() -> dict:
    """Return current webhook info."""
    token = getattr(settings, 'TELEGRAM_BOT_TOKEN', '')
    if not token:
        return {}
    try:
        resp = requests.get(
            f"https://api.telegram.org/bot{token}/getWebhookInfo",
            timeout=10,
        )
        return resp.json()
    except Exception as exc:
        logger.error("getWebhookInfo failed: %s", exc)
        return {}


def get_bot_info() -> dict:
    """Test the token and return bot details."""
    return _api('getMe', use_get=True)


def get_updates(offset: int = 0) -> list:
    """
    Fetch pending updates (used to find admin chat_id on first setup).
    Also used as polling fallback when webhook is not registered.
    """
    data = _api('getUpdates', use_get=True, offset=offset, limit=20, timeout=5)
    return data.get('result', [])


def send_welcome_to_admin(chat_id: str) -> bool:
    """Send a welcome/confirmation message when admin starts the bot."""
    body = (
        "🏨 <b>Bloom Addis Hotel — Live Chat Connected!</b>\n\n"
        "Guest messages from the website will appear here.\n"
        "<b>Reply to any message</b> to respond to that guest directly.\n\n"
        f"Your Chat ID: <code>{chat_id}</code>\n"
        "<i>Copy this and set it as TELEGRAM_ADMIN_CHAT_ID in your .env</i>"
    )
    result = _api('sendMessage', chat_id=chat_id, text=body, parse_mode='HTML')
    return bool(result.get('ok'))
