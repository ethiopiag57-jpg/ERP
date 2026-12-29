# Telegram Bot Configuration - Testing Guide

## ✅ System Status: All Systems Operational

### Quick Start (5 minutes)

#### 1. Access Admin Panel
```
URL: http://localhost:5173/admin/login
Email: admin@hotel.com
Password: Admin@123
```

#### 2. Navigate to Telegram Configuration
- Main Menu → Select "Telegram Bot Configuration" (or use direct link below)
- Direct URL: `http://localhost:5173/admin/telegram-config`

#### 3. You Should See
- ✅ Bot Settings section with token input
- ✅ Test Connection button
- ✅ Enable/disable toggle
- ✅ Message configuration fields
- ✅ Employee Telegram Connections table with live search

---

## Backend API Testing

### Get Bot Configuration
```bash
curl -X GET http://localhost:8000/api/v1/admin/telegram/config/ \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Save Bot Configuration
```bash
curl -X POST http://localhost:8000/api/v1/admin/telegram/config/ \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "bot_token": "YOUR_BOT_TOKEN",
    "bot_username": "YourBotUsername",
    "bot_enabled": true,
    "auto_send_credentials": true
  }'
```

### Get Employees
```bash
curl -X GET http://localhost:8000/api/v1/admin/telegram/employees/ \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Test Bot Connection
```bash
curl -X POST http://localhost:8000/api/v1/admin/telegram/test/ \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "bot_token": "YOUR_BOT_TOKEN"
  }'
```

---

## Getting a Telegram Bot Token

### Step 1: Create Bot on Telegram
1. Open Telegram app or web version
2. Search for `@BotFather`
3. Start conversation: `/start`
4. Create new bot: `/newbot`
5. Follow prompts:
   - Bot name: "Bloom Addis Hotel Staff"
   - Bot username: "BloomAddisHotel_bot" (must be unique, end with _bot)
6. Copy the token provided (e.g., `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)

### Step 2: Test Bot Token
1. Paste token in Telegram Configuration page
2. Click "Test Connection" button
3. You should see green success message with bot name and username

---

## Features Overview

### 📱 Bot Configuration Section
- **Bot Token**: Paste token from @BotFather (password field for security)
- **Test Connection**: Validates token is working
- **Enable/Disable**: Toggle bot on/off
- **Auto-send Credentials**: Automatically send creds when creating employee accounts

### ✉️ Message Templates
- **Welcome Message**: Sent when employee first connects bot
- **Credentials Template**: Sent with login details (use {email} and {password} placeholders)

### 👥 Employee Connections
- See all active employees
- Shows Telegram connection status
- Search by name, employee ID, email
- View last message timestamp
- Statistics: Total, Connected, Verified, Not Connected

---

## How It Works

### Step 1: Setup (Admin)
1. Get Telegram bot token from @BotFather
2. Paste token in Admin Panel
3. Click "Test Connection" to verify
4. Save configuration

### Step 2: Employee Connects (Employee)
1. Employee searches for your bot on Telegram
2. Employee clicks /start command
3. Bot automatically links employee account
4. Telegram chat_id saved in database

### Step 3: Automatic Credential Delivery (Admin)
1. Admin creates employee account via AdminAccounts page
2. If auto-send is enabled and employee has Telegram:
   - Backend automatically sends credentials
   - Uses configured message template
3. Employee receives login info via Telegram

### Step 4: Manual Sending (Admin)
1. Go to Employee Telegram Connections
2. Find employee in list
3. Can manually send messages or credentials
4. All messages logged in TelegramLog

---

## Troubleshooting

### ❌ "Authorization header must contain two space-delimited values"
**Solution**: 
- Frontend now uses correct token from `abh_access_token`
- Ensure you're logged in as admin before accessing page
- Clear browser cache if still seeing error

### ❌ "Network error. Check bot token and try again"
**Possible Causes**:
1. Invalid bot token
2. Bot token expired
3. Network connectivity issue
4. Backend server not running

**Solutions**:
- Verify token format (should be numbers:letters)
- Create new bot token from @BotFather
- Check `python manage.py runserver` is running on port 8000
- Check network connectivity to api.telegram.org

### ❌ "Employee is not connected to Telegram"
**Meaning**: Selected employee doesn't have telegram_chat_id yet

**Solution**:
1. Employee needs to find and start the Telegram bot
2. Employee should send /start command
3. Wait for bot to process request
4. Telegram connection should be established
5. chat_id will appear in employee list

### ❌ "Bot token is required or not configured"
**Solution**:
1. Paste bot token in settings
2. Click "Test Connection" to verify
3. Click "Save Configuration"
4. Refresh page

---

## Database Schema

### TelegramConfig Table
```sql
CREATE TABLE admin_operations_telegramconfig (
  id INTEGER PRIMARY KEY,
  bot_token VARCHAR(200),
  bot_username VARCHAR(100),
  bot_enabled BOOLEAN,
  auto_send_credentials BOOLEAN,
  welcome_message TEXT,
  credentials_template TEXT,
  created_at DATETIME,
  updated_at DATETIME
);
```

### TelegramLog Table
```sql
CREATE TABLE admin_operations_telegramlog (
  id INTEGER PRIMARY KEY,
  employee_id INTEGER,
  chat_id VARCHAR(50),
  message_type VARCHAR(20),
  message TEXT,
  sent_at DATETIME,
  success BOOLEAN,
  error_message TEXT,
  FOREIGN KEY (employee_id) REFERENCES hr_employee(id)
);
```

---

## Key Files

| File | Purpose |
|------|---------|
| `src/pages/admin/AdminTelegramConfig.tsx` | Frontend UI component (500+ lines) |
| `backend/admin_operations/telegram_models.py` | Database models for Telegram config |
| `backend/admin_operations/telegram_views.py` | DRF API views for Telegram endpoints |
| `backend/admin_operations/telegram_bot.py` | Telegram API wrapper class |
| `backend/admin_operations/urls.py` | URL routing for Telegram endpoints |

---

## Configuration Examples

### Example 1: Welcome Message
```
🎉 Welcome to Bloom Addis Hotel!

You are now connected to our staff portal system. 
You will receive important notifications and updates here.

For support, contact HR department.
```

### Example 2: Credentials Template
```
🔐 Your Login Credentials

Username: {email}
Password: {password}

⚠️ Important: Change your password after first login!

🏨 Bloom Addis Hotel
```

### Example 3: Direct Employee Notification
```
👋 Hello John!

Your account has been created in the system.

Your access level: Receptionist
Start date: July 18, 2026

Please change your password on first login.
```

---

## Support

If you encounter issues:

1. **Check Backend Logs**
   ```bash
   tail -f backend.log
   ```

2. **Test API Endpoint Directly**
   ```bash
   python -c "
   import requests
   login = requests.post('http://localhost:8000/api/v1/auth/login/', 
                         json={'email': 'admin@hotel.com', 'password': 'Admin@123'})
   token = login.json()['access']
   config = requests.get('http://localhost:8000/api/v1/admin/telegram/config/', 
                         headers={'Authorization': f'Bearer {token}'})
   print(config.json())
   "
   ```

3. **Verify Database Tables**
   ```bash
   python manage.py shell
   from admin_operations.models import TelegramConfig
   config = TelegramConfig.get_config()
   print(config)
   ```

---

**Last Updated**: July 18, 2026
**Status**: ✅ Production Ready
