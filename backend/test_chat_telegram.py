"""
Full end-to-end test: website chat ↔ Telegram bridge
Run: python test_chat_telegram.py
Requires Django dev server running on :8000
"""
import requests, json, sys

BASE = "http://localhost:8000/api/v1/chat"
SESSION = "e2e-test-session-001"
PASS = []
FAIL = []

def ok(msg):
    PASS.append(msg)
    print(f"  \u2705 {msg}")

def fail(msg, detail=""):
    FAIL.append(msg)
    print(f"  \u274c {msg} {detail}")


print("\n=== Bloom Addis Chat ↔ Telegram Integration Test ===\n")

# ── 1. Guest sends a message ──────────────────────────────────────────────────
print("1. Guest sends message to website chat")
r = requests.post(f"{BASE}/send/", json={
    "session_id": SESSION,
    "guest_name":  "Test Guest",
    "text":        "Hello, I want to book a room"
}, timeout=8)
if r.status_code == 201:
    msg = r.json()
    ok(f"Message saved — id={msg['id'][:8]}... from={msg['from']}")
else:
    fail("Send message failed", f"status={r.status_code} body={r.text[:100]}")
    sys.exit(1)

# ── 2. Poll — should have guest + bot reply ────────────────────────────────────
print("\n2. Poll messages (bot auto-reply expected after 1.5s)")
import time; time.sleep(2.2)
r = requests.get(f"{BASE}/messages/?session={SESSION}", timeout=8)
data = r.json()
msgs = data["messages"]
print(f"   Messages found: {len(msgs)}")
for m in msgs:
    src = m["from"].upper()
    print(f"   [{src:6}] {m['senderName']}: {m['text'][:60]}")

guest_msgs = [m for m in msgs if m["from"] == "guest"]
bot_msgs   = [m for m in msgs if m["from"] == "bot"]
ok("Guest message in DB") if guest_msgs else fail("No guest message found")
ok("Bot auto-reply received") if bot_msgs else fail("Bot did not reply")

# ── 3. Simulate Telegram webhook (staff replies) ──────────────────────────────
print("\n3. Simulate Telegram staff reply via webhook")
webhook_payload = {
    "message": {
        "message_id": 77777,
        "from": {"id": 5001, "first_name": "Sara", "last_name": "Receptionist", "username": "sara_r"},
        "chat": {"id": -1001234567890, "type": "supergroup"},
        "text": "Hello! Your booking is confirmed. Check-in at 3 PM.",
        "reply_to_message": {
            "message_id": 100,
            "from": {"id": 1, "is_bot": True},
            "text": (
                "\U0001F4AC Guest Message\n"
                "\U0001F464 Test Guest  |  \U0001F511 e2e-test\n\n"
                "Hello, I want to book a room\n\n"
                "Reply to respond."
            )
        }
    }
}
r = requests.post(f"{BASE}/webhook/telegram/", json=webhook_payload, timeout=8)
if r.json().get("ok"):
    ok("Webhook accepted (200 ok:true)")
else:
    fail("Webhook rejected", str(r.json()))

# ── 4. Poll again — should have staff reply ────────────────────────────────────
print("\n4. Poll messages after webhook — staff reply should appear")
time.sleep(0.5)
r = requests.get(f"{BASE}/messages/?session={SESSION}", timeout=8)
msgs2 = r.json()["messages"]
staff_msgs = [m for m in msgs2 if m["from"] == "staff"]
print(f"   Total messages now: {len(msgs2)}")
for m in msgs2:
    src = m["from"].upper()
    print(f"   [{src:6}] {m['senderName']}: {m['text'][:60]}")
ok("Staff reply from Telegram in DB") if staff_msgs else fail("Staff reply missing — session prefix mismatch?")

# ── 5. Bot reply endpoint ──────────────────────────────────────────────────────
print("\n5. Bot knowledge base tests")
import os, django
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "hotel_backend.settings")
django.setup()
from chat.bot_replies import get_bot_reply
kb_tests = [
    ("hello",              "Hello"),
    ("book a room",        "book directly"),
    ("check-in time",      "3:00 PM"),
    ("restaurant hours",   "6:30 AM"),
    ("spa treatments",     "Bloom Spa"),
    ("wifi password",      "Wi-Fi"),
    ("parking",            "parking"),
    ("airport transfer",   "airport"),
    ("pool",               "pool"),
    ("unknown xyz 12345",  "team will reply"),
]
for q, expected in kb_tests:
    answer = get_bot_reply(q)
    if expected.lower() in answer.lower():
        ok(f"KB: '{q}' → correct")
    else:
        fail(f"KB: '{q}' expected '{expected}' got: {answer[:50]}")

# ── Summary ────────────────────────────────────────────────────────────────────
print(f"\n{'='*50}")
print(f"PASSED: {len(PASS)}  FAILED: {len(FAIL)}")
if FAIL:
    print("FAILURES:")
    for f in FAIL: print(f"  - {f}")
    sys.exit(1)
else:
    print("ALL TESTS PASSED ✅")
