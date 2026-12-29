# Bloom Addis Hotel — Production Deployment Guide

| | |
|---|---|
| **Backend API** | `https://aurarestuarant.medicodigitals.com` |
| **Frontend** | `https://bloomhotel.medicodigitals.com` |
| **Server OS** | Ubuntu 22.04 LTS |
| **Stack** | Django 4.2 + Gunicorn + PostgreSQL + Nginx + Let's Encrypt |

---

## Before You Start

- [ ] VPS running Ubuntu 22.04 with at least 1 GB RAM
- [ ] DNS A records pointing to your server IP:
  - `aurarestuarant.medicodigitals.com` → server IP
  - `bloomhotel.medicodigitals.com` → server IP
- [ ] Ports **22**, **80**, and **443** open
- [ ] SSH access as root or sudo user

---

## Step 1 — Upload the Project

From your Windows machine:

```bash
scp -r "C:/Users/2M/Documents/Hotel-Booking-Landing-Page--React-Frontend-main" \
    root@YOUR_SERVER_IP:/var/www/addisbloom/repo
```

Or push to GitHub first, then clone on the server:

```bash
# On server:
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git /var/www/addisbloom/repo
```

---

## Step 2 — Create the `.env` File on the Server

```bash
nano /var/www/addisbloom/repo/backend/.env.production
```

Fill in **all** `CHANGE_ME` values:

```env
DJANGO_SETTINGS_MODULE=hotel_backend.settings_production
SECRET_KEY=<run: python3 -c "import secrets; print(secrets.token_hex(50))">
DEBUG=False
ALLOWED_HOSTS=aurarestuarant.medicodigitals.com,localhost

DB_NAME=addisbloom_db
DB_USER=addisbloom_user
DB_PASSWORD=<strong password>
DB_HOST=localhost
DB_PORT=5432

CORS_ALLOWED_ORIGINS=https://bloomhotel.medicodigitals.com,https://aurarestuarant.medicodigitals.com
RESTAURANT_BASE_URL=https://bloomhotel.medicodigitals.com

EMAIL_HOST_USER=mulukencs16@gmail.com
EMAIL_HOST_PASSWORD=<gmail app password from myaccount.google.com/apppasswords>
HOTEL_STAFF_EMAIL=mulukencs16@gmail.com
```

Also set your Google OAuth client ID in `.env.production` (frontend):

```bash
nano /var/www/addisbloom/repo/.env.production
# Set: VITE_GOOGLE_CLIENT_ID=your-real-client-id
```

---

## Step 3 — Set Up PostgreSQL

```bash
sudo -u postgres psql << 'EOF'
CREATE DATABASE addisbloom_db;
CREATE USER addisbloom_user WITH PASSWORD 'your_strong_password';
ALTER ROLE addisbloom_user SET client_encoding TO 'utf8';
ALTER ROLE addisbloom_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE addisbloom_user SET timezone TO 'Africa/Addis_Ababa';
GRANT ALL PRIVILEGES ON DATABASE addisbloom_db TO addisbloom_user;
\q
EOF
```

---

## Step 4 — Run the Deploy Script

```bash
cd /var/www/addisbloom/repo/deploy
chmod +x deploy.sh update.sh
sudo ./deploy.sh
```

The script will:
1. Install Python 3, Node 20, Nginx, PostgreSQL, Certbot
2. Create a Python virtualenv and install all requirements
3. Run Django migrations and `collectstatic`
4. Build the React frontend (`npm run build`)
5. Install and start the `addisbloom-backend` systemd service
6. Configure Nginx for both domains
7. Obtain Let's Encrypt SSL certificates
8. Run a smoke test

---

## Step 5 — Create Django Superuser

```bash
cd /var/www/addisbloom/backend
DJANGO_SETTINGS_MODULE=hotel_backend.settings_production \
/var/www/addisbloom/venv/bin/python manage.py createsuperuser
```

Then visit: `https://aurarestuarant.medicodigitals.com/admin/`

---

## Step 6 — Verify

```bash
# Backend health check
curl https://aurarestuarant.medicodigitals.com/health/

# API rooms endpoint
curl https://aurarestuarant.medicodigitals.com/api/v1/rooms/

# Frontend
curl -I https://bloomhotel.medicodigitals.com/

# Service status
systemctl status addisbloom-backend
```

---

## Ongoing Updates

Every time you push new code:

```bash
# Option A — run update script on the server
ssh root@YOUR_SERVER_IP "bash /var/www/addisbloom/repo/deploy/update.sh"

# Option B — push to GitHub (CI/CD auto-deploys via GitHub Actions)
git push origin main
```

---

## Manual Commands

```bash
# Restart backend
systemctl restart addisbloom-backend

# Rebuild frontend only
cd /var/www/addisbloom/repo && npm ci && npm run build
rsync -a dist/ /var/www/addisbloom/frontend/dist/
chown -R www-data:www-data /var/www/addisbloom/frontend/dist

# View logs
journalctl -u addisbloom-backend -f          # live Gunicorn logs
tail -f /var/log/nginx/aurarestuarant_error.log
tail -f /var/www/addisbloom/backend/logs/django.log

# Renew SSL
certbot renew --dry-run   # test
certbot renew             # renew (cron does this automatically)

# Django shell
cd /var/www/addisbloom/backend
DJANGO_SETTINGS_MODULE=hotel_backend.settings_production \
/var/www/addisbloom/venv/bin/python manage.py shell
```

---

## GitHub Actions Secrets Required

Set these in your repo → Settings → Secrets → Actions:

| Secret | Value |
|---|---|
| `SERVER_HOST` | Your server IP or hostname |
| `SERVER_USER` | `root` (or your sudo user) |
| `SERVER_SSH_KEY` | Private SSH key (contents of `~/.ssh/id_rsa`) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID |

---

## Architecture

```
Browser
  │
  ▼
Nginx (80→443 HTTPS)
  ├── bloomhotel.medicodigitals.com
  │     React SPA → /var/www/addisbloom/frontend/dist/
  │     All routes → index.html (client-side routing)
  │
  └── aurarestuarant.medicodigitals.com
        /api/    → Gunicorn :8000 → Django REST API
        /admin/  → Gunicorn :8000 → Django Admin
        /static/ → staticfiles/ (WhiteNoise)
        /media/  → media/ (uploaded images)
        /health/ → 200 OK

Gunicorn (127.0.0.1:8000 — internal only)
  └── Django 4.2 + DRF + JWT + PostgreSQL
```

---

## Security Checklist

- [ ] `SECRET_KEY` changed from default
- [ ] `DEBUG=False` in production
- [ ] Strong PostgreSQL password set
- [ ] SSL certificate installed (`https://` works)
- [ ] Firewall: only ports 22, 80, 443 open (`ufw status`)
- [ ] Django admin accessible at `/admin/` — superuser created
- [ ] Test booking flow end-to-end from a phone
- [ ] Test restaurant QR scan from a phone
- [ ] Email confirmation received after test booking

---

## DNS Records

Add these **A records** in your DNS panel:

| Subdomain | Type | Value |
|---|---|---|
| `aurarestuarant` | A | `YOUR_SERVER_IP` |
| `bloomhotel` | A | `YOUR_SERVER_IP` |

Check propagation: `nslookup bloomhotel.medicodigitals.com`
