# Telegram Bot Quick Setup Guide

This guide will get your Telegram bot running in 5 minutes.

---

## Step 1: Create Telegram Bot (2 minutes)

1. Open Telegram app
2. Search for `@BotFather`
3. Send command: `/newbot`
4. Choose bot name: `Bloom Addis HR Bot`
5. Choose username: `bloom_addis_hr_bot` (must end with "bot")
6. **SAVE THE TOKEN** - looks like: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`

---

## Step 2: Configure Backend (1 minute)

### Option A: Environment Variable (Recommended)

Create or edit `backend/.env.production`:

```env
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
```

### Option B: Direct Settings

Edit `backend/hotel_backend/settings.py`:

```python
TELEGRAM_BOT_TOKEN = '123456789:ABCdefGHIjklMNOpqrsTUVwxyz'
```

---

## Step 3: Apply Database Migration (1 minute)

```bash
cd backend
python manage.py migrate hr
```

Expected output:
```
Running migrations:
  Applying hr.0005_employee_role_employee_telegram_chat_id... OK
```

---

## Step 4: Get Employee Chat IDs (1 minute per employee)

### Method 1: Using @userinfobot (Easiest)

1. Employee opens Telegram
2. Search for `@userinfobot`
3. Send any message (or click Start)
4. Bot replies with Chat ID (e.g., `123456789`)
5. Give this number to HR

### Method 2: Create Welcome Bot (Advanced)

Create a simple bot command to help employees get their ID:

```python
# backend/hr/management/commands/telegram_bot.py
from django.core.management.base import BaseCommand
from telegram import Update
from telegram.ext import Application, CommandHandler, ContextTypes

class Command(BaseCommand):
    def handle(self, *args, **options):
        async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
            chat_id = update.effective_chat.id
            await update.message.reply_text(
                f"Welcome to Bloom Addis HR Bot! 🏨\n\n"
                f"Your Chat ID is: <code>{chat_id}</code>\n\n"
                f"Please give this ID to your HR officer.",
                parse_mode='HTML'
            )
        
        app = Application.builder().token(settings.TELEGRAM_BOT_TOKEN).build()
        app.add_handler(CommandHandler("start", start))
        app.run_polling()
```

Run: `python manage.py telegram_bot`

---

## Step 5: Add Chat IDs to Employees

### Via Admin Panel
1. Go to admin: `http://localhost:8000/admin/hr/employee/`
2. Edit employee
3. Scroll to "Telegram Chat ID" field
4. Paste the Chat ID
5. Save

### Via API
```bash
curl -X PATCH http://localhost:8000/api/v1/hr/employees/1/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"telegram_chat_id": "123456789"}'
```

### Via Staff Self-Service
Employee can add their own Chat ID:
```bash
curl -X PATCH http://localhost:8000/api/v1/hr/staff/profile/ \
  -H "Authorization: Bearer EMPLOYEE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"telegram_chat_id": "123456789"}'
```

---

## Step 6: Test Notifications

### Test in Django Shell

```bash
cd backend
python manage.py shell
```

```python
from hr.models import Employee
from hr.telegram_integration import telegram_notifier

# Get employee with telegram_chat_id
emp = Employee.objects.get(email='test@example.com')
print(f"Chat ID: {emp.telegram_chat_id}")

# Send test message
result = telegram_notifier.send_message(
    emp.telegram_chat_id,
    "<b>✅ Test Successful!</b>\n\n"
    "Your Telegram bot is working! 🎉\n\n"
    "You will now receive HR notifications here.",
    parse_mode='HTML'
)

print(f"Message sent: {result}")
```

### Test via HR Actions

1. **Test Shift Assignment:**
   - Create shift assignment for employee
   - Employee should receive notification

2. **Test Leave Approval:**
   - Approve a leave request
   - Employee should receive notification

3. **Test Payslip:**
   - Process payroll
   - Employees should receive payslip notifications

---

## Verification Checklist

- [ ] Bot created and token saved
- [ ] Token added to backend settings
- [ ] Migration applied successfully
- [ ] At least one employee has Chat ID
- [ ] Test message sent successfully
- [ ] Employee received test message
- [ ] Notifications working for real events

---

## Troubleshooting

### Bot Token Invalid
**Error:** `Unauthorized` or `Invalid token`
**Fix:** Double-check token, ensure no extra spaces

### Messages Not Sending
**Error:** `Chat not found` or `Bad Request`
**Fix:** 
1. Verify Chat ID is correct
2. Employee must start conversation with bot first
3. Check employee's `telegram_chat_id` field

### Python Errors
**Error:** `No module named 'requests'`
**Fix:** 
```bash
pip install requests
# or
pip install -r requirements.txt
```

---

## Quick Commands

```bash
# Apply migration
python manage.py migrate hr

# Test in shell
python manage.py shell

# Check logs
python manage.py runserver  # Watch console for Telegram logs

# Install dependencies
pip install requests
```

---

## Next Steps

1. ✅ Set up bot and test basic messaging
2. 📱 Roll out to all employees gradually
3. 📊 Monitor notification delivery
4. 🎨 Customize message templates in `telegram_integration.py`
5. ⚡ Set up scheduled tasks for daily/weekly reports
6. 🤖 Add bot commands (`/status`, `/help`, etc.)

---

## Sample Message Templates

You can customize messages in `backend/hr/telegram_integration.py`:

```python
def notify_shift_assignment(self, employee, shift, start_date, end_date):
    message = f"""
🔔 <b>New Shift Assignment</b>

Hello {employee.name}! 👋

📅 <b>Shift:</b> {shift.name}
⏰ <b>Time:</b> {shift.start_time} - {shift.end_time}
📆 <b>Date:</b> {start_date}
⏸️ <b>Break:</b> {shift.break_minutes} min

Have a great shift! 💪
    """
    return self.send_message(employee.telegram_chat_id, message)
```

---

## Support

For help:
- Review [Full Documentation](./STAFF_ROLE_TELEGRAM_DOCUMENTATION.md)
- Check [Telegram Bot API Docs](https://core.telegram.org/bots/api)
- Test in Django shell first
- Check server logs for errors

---

**Setup Time:** ~5 minutes  
**Difficulty:** Easy  
**Prerequisites:** Django backend running, Telegram account
