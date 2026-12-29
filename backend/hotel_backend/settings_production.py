"""
Production settings for Bloom Addis Hotel Backend.
Domain: aurarestuarant.medicodigitals.com

Usage:
    export DJANGO_SETTINGS_MODULE=hotel_backend.settings_production

Required environment variables (set in backend/.env on the server):
    SECRET_KEY          — long random string (python3 -c "import secrets;print(secrets.token_hex(50))")
    DB_NAME             — PostgreSQL database name
    DB_USER             — PostgreSQL user
    DB_PASSWORD         — PostgreSQL password
    DB_HOST             — database host (default: localhost)
    DB_PORT             — database port (default: 5432)
    ALLOWED_HOSTS       — comma-separated hostnames
    RESTAURANT_BASE_URL — https://bloomhotel.medicodigitals.com
    EMAIL_HOST_USER     — Gmail address
    EMAIL_HOST_PASSWORD — Gmail app password (not your real password)
"""
from .settings import *  # noqa: F401,F403 — import all base settings then override
import os
from pathlib import Path
from decouple import config, Csv

# ── Security ──────────────────────────────────────────────────────────────────
SECRET_KEY   = config('SECRET_KEY')
DEBUG        = False
ALLOWED_HOSTS = config(
    'ALLOWED_HOSTS',
    default='aurarestuarant.medicodigitals.com,localhost',
    cast=Csv(),
)

# ── Database — PostgreSQL ─────────────────────────────────────────────────────
DATABASES = {
    'default': {
        'ENGINE':   'django.db.backends.postgresql',
        'NAME':     config('DB_NAME',     default='addisbloom_db'),
        'USER':     config('DB_USER',     default='addisbloom_user'),
        'PASSWORD': config('DB_PASSWORD', default=''),
        'HOST':     config('DB_HOST',     default='localhost'),
        'PORT':     config('DB_PORT',     default='5432'),
        'CONN_MAX_AGE': 60,
        'OPTIONS': {
            'sslmode': config('DB_SSLMODE', default='prefer'),
        },
    }
}

# ── Static & Media files ──────────────────────────────────────────────────────
STATIC_URL  = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'  # noqa: F405
MEDIA_URL   = '/media/'
MEDIA_ROOT  = BASE_DIR / 'media'        # noqa: F405

# WhiteNoise — serve static files directly from Gunicorn (no extra Nginx rule needed)
STATICFILES_STORAGE = 'whitenoise.storage.CompressedManifestStaticFilesStorage'
MIDDLEWARE.insert(1, 'whitenoise.middleware.WhiteNoiseMiddleware')  # noqa: F405

# ── CORS ──────────────────────────────────────────────────────────────────────
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOWED_ORIGINS = config(
    'CORS_ALLOWED_ORIGINS',
    default='https://bloomhotel.medicodigitals.com,https://aurarestuarant.medicodigitals.com',
    cast=Csv(),
)
CORS_ALLOW_CREDENTIALS = True

# ── Restaurant QR base URL ────────────────────────────────────────────────────
RESTAURANT_BASE_URL = config(
    'RESTAURANT_BASE_URL',
    default='https://bloomhotel.medicodigitals.com',
)

# ── HTTPS / Security headers ──────────────────────────────────────────────────
SECURE_PROXY_SSL_HEADER       = ('HTTP_X_FORWARDED_PROTO', 'https')
SECURE_SSL_REDIRECT            = True
SESSION_COOKIE_SECURE          = True
SESSION_COOKIE_HTTPONLY        = True
CSRF_COOKIE_SECURE             = True
CSRF_COOKIE_HTTPONLY           = True
SECURE_HSTS_SECONDS            = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD            = True
SECURE_CONTENT_TYPE_NOSNIFF    = True
SECURE_BROWSER_XSS_FILTER      = True
X_FRAME_OPTIONS                = 'DENY'

# ── JWT — tighter lifetimes in production ─────────────────────────────────────
from datetime import timedelta  # noqa: E402
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME':  timedelta(hours=2),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS':  True,
    'BLACKLIST_AFTER_ROTATION': True,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

# ── Email ─────────────────────────────────────────────────────────────────────
EMAIL_BACKEND       = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST          = 'smtp.gmail.com'
EMAIL_PORT          = 587
EMAIL_USE_TLS       = True
EMAIL_HOST_USER     = config('EMAIL_HOST_USER',     default='')
EMAIL_HOST_PASSWORD = config('EMAIL_HOST_PASSWORD', default='')
DEFAULT_FROM_EMAIL  = f'Bloom Addis Hotel <{EMAIL_HOST_USER}>'
HOTEL_STAFF_EMAIL   = config('HOTEL_STAFF_EMAIL', default=EMAIL_HOST_USER)

# ── Logging — write to file + stderr ──────────────────────────────────────────
_LOG_DIR = BASE_DIR / 'logs'  # noqa: F405
_LOG_DIR.mkdir(exist_ok=True)  # ensure directory exists before Gunicorn starts

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {
            'format': '[{levelname}] {asctime} {module}: {message}',
            'style': '{',
        },
    },
    'handlers': {
        'file': {
            'class':     'logging.handlers.RotatingFileHandler',
            'filename':  str(_LOG_DIR / 'django.log'),
            'maxBytes':  10 * 1024 * 1024,   # 10 MB
            'backupCount': 5,
            'formatter': 'verbose',
        },
        'console': {
            'class':     'logging.StreamHandler',
            'formatter': 'verbose',
        },
    },
    'root': {
        'handlers': ['file', 'console'],
        'level':    'WARNING',
    },
    'loggers': {
        'django': {
            'handlers':  ['file', 'console'],
            'level':     'WARNING',
            'propagate': False,
        },
        'hotel_backend.email_service': {
            'handlers':  ['file', 'console'],
            'level':     'INFO',
            'propagate': False,
        },
    },
}
