# Bloom Addis Hotel — Django REST Backend

Full production-ready REST API for the Bloom Addis Hotel React frontend.

---

## Quick Start

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Apply database migrations
python manage.py migrate

# 3. Seed all 8 rooms + demo accounts
python manage.py seed_rooms

# 4. (Optional) Create a Django superuser for /admin UI
python manage.py createsuperuser

# 5. Start the development server
python manage.py runserver
```

- API:        **http://localhost:8000/api/v1/**
- Admin UI:   **http://localhost:8000/admin/**

---

## Email Configuration

Emails are sent via Gmail SMTP. Already configured with:

```
EMAIL_HOST_USER     = mulukencs16@gmail.com
EMAIL_HOST_PASSWORD = (App Password set in settings.py)
```

**Emails sent automatically:**
| Trigger | Email sent to |
|---|---|
| New booking created | Guest (confirmation) + Staff (alert) |
| Payment marked as paid | Guest (receipt) |
| Payment marked as refunded | Guest (refund notice) |
| Booking cancelled (guest or admin) | Guest (cancellation + refund info) |
| Newsletter subscribe | Subscriber (welcome) |
| Contact form submitted | Guest (acknowledgement) + Staff (notification) |
| Daily at 9 AM (cron) | Guests checking in tomorrow (reminder) |

**Send check-in reminders manually:**
```bash
python manage.py send_checkin_reminders
python manage.py send_checkin_reminders --dry-run       # preview only
python manage.py send_checkin_reminders --days-ahead 2  # 2 days before
```

**Schedule daily reminders (Linux cron):**
```bash
0 9 * * * /path/to/python /path/to/backend/manage.py send_checkin_reminders
```

---

## Demo Accounts

| Role    | Email                      | Password |
|---------|----------------------------|----------|
| Guest   | abebe@example.com          | guest123 |
| Guest   | sara@example.com           | guest123 |
| Guest   | james@example.com          | guest123 |
| Admin   | admin@addisbloom.com       | admin123 |
| Manager | manager@addisbloom.com     | admin123 |

---

## API Reference

### Auth  — `/api/v1/auth/`
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `guest/register/` | Create guest account + JWT | Public |
| POST | `login/` | Login (guest or staff) → JWT | Public |
| POST | `logout/` | Blacklist refresh token | Authenticated |
| POST | `token/refresh/` | Refresh access token | Public |
| GET/PATCH | `profile/` | View / update own profile | Authenticated |
| POST | `change-password/` | Change own password | Authenticated |
| GET/POST | `admin/users/` | List / create users | Staff only |
| GET/PATCH/DELETE | `admin/users/<id>/` | Manage single user | Staff only |

### Rooms  — `/api/v1/rooms/`
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `` | List rooms (with filters) | Public |
| GET | `<id>/` | Full room detail + facilities | Public |
| GET | `<id>/availability/` | Date availability check | Public |
| GET/POST | `facilities/` | List / create facilities | Public / Staff |
| POST | `admin/create/` | Create room | Staff only |
| GET/PATCH/DELETE | `admin/<id>/` | Manage single room | Staff only |

**Room list filters:** `?adults=2&kids=1&check_in=2026-07-10&check_out=2026-07-14&min_price=100&max_price=400`

### Bookings  — `/api/v1/bookings/`
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `` | Create booking (sends emails) | Public |
| GET | `my/` | List own bookings | Guest |
| POST | `<id>/cancel/` | Cancel own booking (sends email) | Guest |
| GET | `confirm/<code>/` | Look up by confirmation code | Public |
| GET | `admin/` | List all bookings | Staff only |
| GET | `admin/dashboard/` | Live dashboard stats | Staff only |
| GET | `admin/<id>/` | Booking detail | Staff only |
| PATCH | `admin/<id>/` | Update status / payment (sends emails) | Staff only |
| DELETE | `admin/<id>/` | Hard delete | Staff only |

### Newsletter & Contact
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `newsletter/subscribe/` | Subscribe + send welcome email | Public |
| POST | `contact/` | Submit form + send emails | Public |

---

## Authentication

All protected endpoints require a JWT Bearer token in the header:

```
Authorization: Bearer <access_token>
```

Tokens expire after **24 hours**. Refresh with:
```
POST /api/v1/auth/token/refresh/
{ "refresh": "<refresh_token>" }
```

---

## Production Checklist

Before deploying to production:

- [ ] Set a strong `SECRET_KEY` (50+ random characters)
- [ ] Set `DEBUG = False`
- [ ] Set `ALLOWED_HOSTS` to your domain
- [ ] Set `CORS_ALLOW_ALL_ORIGINS = False`, add your frontend domain to `CORS_ALLOWED_ORIGINS`
- [ ] Use PostgreSQL instead of SQLite
- [ ] Set `SESSION_COOKIE_SECURE = True`
- [ ] Set `CSRF_COOKIE_SECURE = True`
- [ ] Set `SECURE_SSL_REDIRECT = True`
- [ ] Store `EMAIL_HOST_PASSWORD` and `SECRET_KEY` in environment variables, not in code
- [ ] Configure Celery or cron for daily check-in reminders
