"""
cPanel Production Settings — Bloom Addis Hotel
===============================================
No environment variables needed — all values are set directly here.

AFTER UPLOADING TO CPANEL:
  1. Generate a secret key in cPanel Terminal:
       python3 -c "import secrets; print(secrets.token_hex(50))"
  2. Paste it in SECRET_KEY below
  3. Fill in your Gmail App Password in EMAIL_HOST_PASSWORD
  4. That's it — no env var UI needed.
"""
from .settings import *   # noqa: F401, F403  — import dev base then override
from pathlib import Path
from datetime import timedelta
import os

# ═══════════════════════════════════════════════════════════════════════════════
# ▼▼▼  EDIT THESE VALUES — everything else can stay as-is  ▼▼▼
# ═══════════════════════════════════════════════════════════════════════════════

# Generate with: python3 -c "import secrets; print(secrets.token_hex(50))"
SECRET_KEY = 'CHANGE_ME_paste_your_generated_secret_key_here'

# Your cPanel username (shows in top-right corner of cPanel)
CPANEL_USERNAME = 'medicodi'

# Your domain names
API_DOMAIN      = 'aurarestuarant.medicodigitals.com'
FRONTEND_DOMAIN = 'bloomhotel.medicodigitals.com'

# Gmail App Password (NOT your real Gmail password)
# Get it at: https://myaccount.google.com/apppasswords
EMAIL_ADDRESS       = 'mulukencs16@gmail.com'
EMAIL_APP_PASSWORD  = 'aqfq vcwq ciqw mlkk'

# ═══════════════════════════════════════════════════════════════════════════════
# Everything below is calculated automatically — do not edit
# ═══════════════════════════════════════════════════════════════════════════════

DEBUG = False

ALLOWED_HOSTS = [
    API_DOMAIN,
    f'www.{API_DOMAIN}',
    'localhost',
    '127.0.0.1',
]

# ── Database — SQLite (zero config, no driver needed) ─────────────────────────
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME':   BASE_DIR / 'db.sqlite3',  # noqa: F405
    }
}

# ── Paths — calculated from cPanel home ───────────────────────────────────────
_HOME       = Path(f'/home/{CPANEL_USERNAME}')
_API_PUBLIC = _HOME / 'public_html' / API_DOMAIN

# Static files — Apache serves these directly
STATIC_URL  = '/static/'
STATIC_ROOT = _API_PUBLIC / 'static'

# Media files — uploaded images
MEDIA_URL  = '/media/'
MEDIA_ROOT = _API_PUBLIC / 'media'

# ── CORS ──────────────────────────────────────────────────────────────────────
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOWED_ORIGINS   = [
    f'https://{FRONTEND_DOMAIN}',
    f'https://{API_DOMAIN}',
    f'https://www.{FRONTEND_DOMAIN}',
]
CORS_ALLOW_CREDENTIALS = True

# ── Restaurant QR base URL ────────────────────────────────────────────────────
RESTAURANT_BASE_URL = f'https://{FRONTEND_DOMAIN}'

# ── HTTPS / security ──────────────────────────────────────────────────────────
SECURE_PROXY_SSL_HEADER     = ('HTTP_X_FORWARDED_PROTO', 'https')
SECURE_SSL_REDIRECT         = False   # Apache .htaccess handles this
SESSION_COOKIE_SECURE       = True
SESSION_COOKIE_HTTPONLY     = True
CSRF_COOKIE_SECURE          = True
CSRF_COOKIE_HTTPONLY        = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS             = 'DENY'
SECURE_HSTS_SECONDS         = 31536000   # 1 year — only set after SSL confirmed

# ── JWT ───────────────────────────────────────────────────────────────────────
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME':    timedelta(hours=2),
    'REFRESH_TOKEN_LIFETIME':   timedelta(days=7),
    'ROTATE_REFRESH_TOKENS':    True,
    'BLACKLIST_AFTER_ROTATION': True,
    'AUTH_HEADER_TYPES':        ('Bearer',),
}

# ── Email ─────────────────────────────────────────────────────────────────────
EMAIL_BACKEND      = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST         = 'smtp.gmail.com'
EMAIL_PORT         = 465
EMAIL_USE_SSL      = True
EMAIL_USE_TLS      = False
EMAIL_HOST_USER    = EMAIL_ADDRESS
EMAIL_HOST_PASSWORD = EMAIL_APP_PASSWORD
DEFAULT_FROM_EMAIL = f'Bloom Addis Hotel <{EMAIL_ADDRESS}>'
HOTEL_STAFF_EMAIL  = EMAIL_ADDRESS

# ── Logging ───────────────────────────────────────────────────────────────────
_LOG_DIR = BASE_DIR / 'logs'   # noqa: F405  ~/addisbloom_backend/logs/
_LOG_DIR.mkdir(exist_ok=True)

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'simple': {
            'format': '[{levelname}] {asctime} {module}: {message}',
            'style': '{',
        },
    },
    'handlers': {
        'file': {
            'class':       'logging.handlers.RotatingFileHandler',
            'filename':    str(_LOG_DIR / 'django.log'),
            'maxBytes':    5 * 1024 * 1024,   # 5 MB per file
            'backupCount': 3,
            'formatter':   'simple',
        },
    },
    'root': {
        'handlers': ['file'],
        'level':    'WARNING',
    },
    'loggers': {
        'django': {
            'handlers': ['file'], 'level': 'WARNING', 'propagate': False,
        },
        'hotel_backend.email_service': {
            'handlers': ['file'], 'level': 'INFO', 'propagate': False,
        },
    },
}
