# Bloom Addis Hotel — cPanel Deployment Guide

| | |
|---|---|
| **Backend API** | `https://aurarestuarant.medicodigitals.com` |
| **Frontend SPA** | `https://bloomhotel.medicodigitals.com` |
| **Hosting** | cPanel (shared / managed hosting) |
| **WSGI** | Phusion Passenger (built into cPanel — no Gunicorn needed) |
| **Database** | MySQL / MariaDB (cPanel default) |
| **Python** | 3.11 (or highest available in your cPanel) |

---

## Architecture on cPanel

```
Browser
  │
  ▼
Apache (managed by cPanel)
  ├── bloomhotel.medicodigitals.com
  │     ~/public_html/bloomhotel/   ← React dist + .htaccess
  │     All routes → index.html     ← SPA client-side routing
  │
  └── aurarestuarant.medicodigitals.com
        ~/public_html/aurarestuarant/  ← .htaccess (Passenger entry)
        Passenger → ~/addisbloom_backend/passenger_wsgi.py → Django
        /static/ → ~/public_html/aurarestuarant/static/
        /media/  → ~/public_html/aurarestuarant/media/

Django app lives OUTSIDE public_html (secure):
  ~/addisbloom_backend/
```

> **No Gunicorn, no systemd, no nginx** — cPanel's Apache + Passenger handles all of this automatically.

---

## Pre-deployment Checklist

- [ ] cPanel account active with Python App support (check under **Software**)
- [ ] Two subdomains created and pointing correctly (Step 1)
- [ ] MySQL database + user created (Step 2)
- [ ] Node.js 20 available locally to build the frontend

---

## Step 1 — Create Subdomains in cPanel

1. Log into **cPanel → Domains → Subdomains**
2. Create subdomain: `bloomhotel` → Document root: `public_html/bloomhotel`
3. Create subdomain: `aurarestuarant` → Document root: `public_html/aurarestuarant`
4. Go to **cPanel → SSL/TLS → AutoSSL** → run AutoSSL to get free SSL for both

---

## Step 2 — Create MySQL Database

1. cPanel → **MySQL Databases**
2. Under "Create New Database" → name: `addisbloom` → **Create Database**
   - Full name becomes: `medicodigitals_addisbloom`
3. Under "MySQL Users" → username: `abhuser`, password: **strong password** → **Create User**
   - Full name becomes: `medicodigitals_abhuser`
4. Under "Add User to Database" → select both → **All Privileges** → **Add**
5. Save these credentials — needed in Step 6

---

## Step 3 — Upload the Backend

### Fastest: cPanel File Manager

1. cPanel → **File Manager** → go to your home directory (`/home/yourusername/`)
2. Click **+ Folder** → name it `addisbloom_backend`
3. Go inside `addisbloom_backend`, click **Upload**
4. Upload a `.zip` of the `backend/` folder contents, then extract it

### Via SFTP (FileZilla or WinSCP)

```
Protocol: SFTP
Host:     your-domain.com  (or server IP)
Username: your_cpanel_username
Password: your_cpanel_password
Port:     22
```

Upload contents of the local `backend/` folder to `~/addisbloom_backend/`

### Via SSH (if enabled)

```bash
# From your Windows PC (Git Bash):
scp -r "C:/Users/2M/Documents/Hotel-Booking-Landing-Page--React-Frontend-main/backend/." \
    YOUR_USER@YOUR_HOST:~/addisbloom_backend/
```

---

## Step 4 — Set Up Python App in cPanel

1. cPanel → **Software** → **Setup Python App**
2. Click **Create Application** and fill in:

| Field | Value |
|---|---|
| Python version | `3.11` (pick highest available) |
| Application root | `addisbloom_backend` |
| Application URL | `aurarestuarant.medicodigitals.com` |
| Application startup file | `passenger_wsgi.py` |
| Application Entry point | `application` |
| Passenger log file | `logs/passenger.log` |

3. Click **Create** — cPanel auto-creates the virtualenv

4. In the app panel, click **"Open Terminal"** (or the terminal icon):

```bash
# Install Python packages
pip install -r ~/addisbloom_backend/requirements.txt

# Test MySQL driver (try mysqlclient first — faster)
python -c "import MySQLdb; print('mysqlclient OK')"
# If that fails, PyMySQL is the fallback (already handled in __init__.py):
# python -c "import pymysql; print('PyMySQL OK')"
```

> `mysqlclient` requires `libmysqlclient` dev headers. If it fails to install,
> just run `pip install PyMySQL` — the `hotel_backend/__init__.py` file
> automatically falls back to it.

---

## Step 5 — Set Environment Variables

In the Python App panel → click your app → scroll to **Environment variables**:

| Variable | Value |
|---|---|
| `DJANGO_SETTINGS_MODULE` | `hotel_backend.settings_cpanel` |
| `DJANGO_SECRET_KEY` | *(generate below)* |
| `ALLOWED_HOSTS` | `aurarestuarant.medicodigitals.com,localhost` |
| `DB_NAME` | `medicodigitals_addisbloom` |
| `DB_USER` | `medicodigitals_abhuser` |
| `DB_PASSWORD` | your DB password |
| `DB_HOST` | `localhost` |
| `DB_PORT` | `3306` |
| `CORS_ALLOWED_ORIGINS` | `https://bloomhotel.medicodigitals.com,https://aurarestuarant.medicodigitals.com` |
| `RESTAURANT_BASE_URL` | `https://bloomhotel.medicodigitals.com` |
| `EMAIL_HOST_USER` | `mulukencs16@gmail.com` |
| `EMAIL_HOST_PASSWORD` | your Gmail App Password |
| `HOTEL_STAFF_EMAIL` | `mulukencs16@gmail.com` |

**Generate SECRET_KEY** in the cPanel Terminal:
```bash
python3 -c "import secrets; print(secrets.token_hex(50))"
```

Click **Save** after adding all variables.

> Also see `deploy/cpanel/env_variables.txt` for a copy-paste reference.

---

## Step 6 — Run Django Setup

In the cPanel Terminal (Python App → Open Terminal):

```bash
cd ~/addisbloom_backend

# 1. Create all database tables
python manage.py migrate --settings=hotel_backend.settings_cpanel

# 2. Serve static files via Apache
python manage.py collectstatic --noinput --settings=hotel_backend.settings_cpanel

# 3. Seed rooms, facilities, and demo accounts
python manage.py seed_rooms --settings=hotel_backend.settings_cpanel

# 4. Seed restaurant menu (optional)
python manage.py seed_menu --settings=hotel_backend.settings_cpanel

# 5. Create your admin superuser
python manage.py createsuperuser --settings=hotel_backend.settings_cpanel
```

---

## Step 7 — Configure .htaccess Files

### Backend API subdomain

1. Open `deploy/cpanel/backend.htaccess` in a text editor
2. Edit the two lines that say `← CHANGE THIS`:
   - Replace `medicodigitals` with your actual **cPanel username**
   - Replace `3.11` with your **Python App version**
3. Upload the edited file to: `~/public_html/aurarestuarant/.htaccess`

```bash
# In cPanel Terminal (after editing):
cp ~/addisbloom_backend/deploy/cpanel/backend.htaccess \
   ~/public_html/aurarestuarant/.htaccess
```

### Frontend subdomain

```bash
# In cPanel Terminal:
cp ~/addisbloom_backend/deploy/cpanel/frontend.htaccess \
   ~/public_html/bloomhotel/.htaccess
```

---

## Step 8 — Build and Upload React Frontend

### On your Windows machine

Open a terminal in the project root:

```bash
# Edit .env.production first — set your Google Client ID
# VITE_API_BASE_URL is already set to https://aurarestuarant.medicodigitals.com/api/v1

npm run build
```

Output is in the `dist/` folder.

### Upload to cPanel

**Option A — File Manager:**
1. cPanel → File Manager → `public_html/bloomhotel/`
2. Upload a `.zip` of everything **inside** `dist/` (not the dist folder itself)
3. Extract in place

**Option B — SFTP:**
Upload all files from local `dist/` to `~/public_html/bloomhotel/`

**Option C — SSH:**
```bash
scp -r "C:/Users/2M/Documents/Hotel-Booking-Landing-Page--React-Frontend-main/dist/." \
    YOUR_USER@YOUR_HOST:~/public_html/bloomhotel/
```

---

## Step 9 — Restart the App

cPanel → **Setup Python App** → find your app → click **Restart** (↺ icon).

Wait 10–30 seconds for Passenger to reload.

---

## Step 10 — Set Up Cron Jobs (Check-in Reminders)

cPanel → **Advanced** → **Cron Jobs**

Add this cron job (daily at 9 AM):

| Field | Value |
|---|---|
| Minute | `0` |
| Hour | `9` |
| Day | `*` |
| Month | `*` |
| Weekday | `*` |

**Command** (paste as one line, replace `3.11` with your Python version):
```
DJANGO_SETTINGS_MODULE=hotel_backend.settings_cpanel ~/virtualenv/addisbloom_backend/3.11/bin/python ~/addisbloom_backend/manage.py send_checkin_reminders >> ~/addisbloom_backend/logs/cron.log 2>&1
```

Add a second cron job to clean expired JWT tokens (weekly, Sunday 2 AM):

| Field | Value |
|---|---|
| Minute | `0` |
| Hour | `2` |
| Day | `*` |
| Month | `*` |
| Weekday | `0` |

**Command:**
```
DJANGO_SETTINGS_MODULE=hotel_backend.settings_cpanel ~/virtualenv/addisbloom_backend/3.11/bin/python ~/addisbloom_backend/manage.py flushexpiredtokens >> ~/addisbloom_backend/logs/cron.log 2>&1
```

> See `deploy/cpanel/cpanel_cron.txt` for a formatted reference.

---

## Step 11 — Verify Everything Works

```
# API health check
https://aurarestuarant.medicodigitals.com/health/

# Room listing
https://aurarestuarant.medicodigitals.com/api/v1/rooms/

# Django Admin (login with superuser)
https://aurarestuarant.medicodigitals.com/admin/

# React frontend
https://bloomhotel.medicodigitals.com/

# Test a room detail page (client-side routing)
https://bloomhotel.medicodigitals.com/room/1

# Test booking flow
https://bloomhotel.medicodigitals.com/book/1
```

---

## Updating After Code Changes

### Backend update (no model changes)
1. Upload changed `.py` files to `~/addisbloom_backend/` via File Manager or SFTP
2. cPanel → **Setup Python App** → click **Restart**

### Backend update (model changes — new migration)
```bash
# In cPanel Terminal:
cd ~/addisbloom_backend
python manage.py migrate --settings=hotel_backend.settings_cpanel
```
Then restart the app.

### Frontend update
1. On your Windows machine: `npm run build`
2. Upload new `dist/` contents to `~/public_html/bloomhotel/` (replace all)
3. No restart needed — Apache serves static files directly

---

## Troubleshooting

### App shows "Application Error" page
```bash
# Check Passenger error log:
cat ~/addisbloom_backend/logs/passenger.log
# or
cat ~/logs/passenger.log
```

### Django errors
```bash
cat ~/addisbloom_backend/logs/django.log
```

### `mysqlclient` fails to install
```bash
pip install PyMySQL
```
The `hotel_backend/__init__.py` auto-detects this and patches Django. No other change needed.

### Static files return 404
```bash
# Re-run collectstatic and check the output path:
python manage.py collectstatic --noinput --settings=hotel_backend.settings_cpanel
ls ~/public_html/aurarestuarant/static/
```

### CORS errors in browser console
- Confirm `CORS_ALLOWED_ORIGINS` includes `https://bloomhotel.medicodigitals.com` (exact, no trailing slash)
- Restart the Python app after any env var change

### React page refresh gives 404
- Confirm `frontend.htaccess` exists in `~/public_html/bloomhotel/`
- Confirm the file content has `RewriteRule ^ index.html [L]`

### Email not sending
```bash
# Test email from Django shell:
python manage.py shell --settings=hotel_backend.settings_cpanel
>>> from django.core.mail import send_mail
>>> send_mail('Test', 'Hello', 'mulukencs16@gmail.com', ['mulukencs16@gmail.com'])
```
- Confirm `EMAIL_HOST_PASSWORD` is a Gmail **App Password** (not your real Gmail password)
- App Password requires 2FA on your Google account: https://myaccount.google.com/apppasswords

### Passenger not picking up env vars
- Set vars in the **Setup Python App** UI panel — NOT in `.htaccess`
- After saving, always click **Restart**

---

## Full File Structure on cPanel

```
/home/yourusername/
│
├── addisbloom_backend/              ← Django app (PRIVATE — not web accessible)
│   ├── passenger_wsgi.py            ← Passenger entry point
│   ├── manage.py
│   ├── manage_cpanel.sh             ← Helper script for management commands
│   ├── requirements.txt
│   ├── .env                         ← Your secrets (copied from .env.cpanel template)
│   │
│   ├── hotel_backend/
│   │   ├── __init__.py              ← MySQL/PyMySQL auto-detect
│   │   ├── settings.py              ← Dev settings
│   │   ├── settings_cpanel.py       ← cPanel production settings  ← USED
│   │   ├── settings_production.py   ← VPS/Ubuntu settings (not used on cPanel)
│   │   ├── urls.py                  ← URL routes + health check
│   │   ├── wsgi.py
│   │   └── email_service.py
│   │
│   ├── accounts/                    ← Auth, users, JWT
│   ├── bookings/                    ← Booking CRUD, emails
│   ├── rooms/                       ← Room listings, facilities
│   ├── reviews/                     ← Guest reviews
│   ├── restaurant/                  ← Restaurant menu, orders, tables
│   │
│   └── logs/
│       ├── django.log               ← Django app logs
│       ├── passenger.log            ← Passenger/WSGI logs
│       └── cron.log                 ← Cron job output
│
├── public_html/
│   │
│   ├── bloomhotel/                  ← React SPA (PUBLIC)
│   │   ├── index.html
│   │   ├── assets/                  ← Hashed JS/CSS bundles (1yr cache)
│   │   └── .htaccess                ← SPA routing + cache headers
│   │
│   ├── aurarestuarant/              ← API subdomain root (PUBLIC)
│   │   ├── .htaccess                ← Passenger config + security
│   │   ├── static/                  ← Django collectstatic output
│   │   └── media/                   ← Uploaded images (rooms, menu)
│   │
│   └── (other subdomains / root site)
│
└── virtualenv/
    └── addisbloom_backend/
        └── 3.11/
            └── bin/
                ├── python3          ← Python used by Passenger
                └── pip
```

---

## Security Notes

- `addisbloom_backend/` is **outside** `public_html/` — Python source files are never directly accessible via HTTP
- The `.htaccess` blocks direct access to `.env`, `manage.py`, `settings*.py` as a second layer of defence
- `DEBUG = False` is hardcoded in `settings_cpanel.py`
- All cookies are `Secure` and `HttpOnly` in production
- HSTS is enabled once SSL is confirmed working (set `SECURE_HSTS_SECONDS = 31536000`)
