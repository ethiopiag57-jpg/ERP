"""
Django settings for Bloom Addis Hotel backend.
"""
import os
from pathlib import Path
from datetime import timedelta

BASE_DIR = Path(__file__).resolve().parent.parent

# ── Load .env file if it exists (dev convenience) ─────────────────────────────
_env_file = BASE_DIR / '.env'
if _env_file.exists():
    with open(_env_file) as _f:
        for _line in _f:
            _line = _line.strip()
            if _line and not _line.startswith('#') and '=' in _line:
                _key, _, _val = _line.partition('=')
                os.environ.setdefault(_key.strip(), _val.strip())

SECRET_KEY = os.getenv(
    'DJANGO_SECRET_KEY',
    'django-insecure-addis-bloom-hotel-secret-key-change-in-production-2024'
)

DEBUG = os.getenv('DJANGO_DEBUG', 'True').lower() in ('1', 'true', 'yes')

ALLOWED_HOSTS = os.getenv('ALLOWED_HOSTS', '*').split(',')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    # Third-party
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
    # Local apps
    'accounts',
    'rooms',
    'bookings',
    'reviews',
    'restaurant',
    'hr',
    'config',
    'frontoffice',
    'admin_operations',  # New app for admin features
    'recruitment',       # Recruitment workflow (RM-01 → RM-06)
    'chat',              # Live chat ↔ Telegram bridge
    'packages',          # Special Offers & Packages
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'hotel_backend.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'hotel_backend.wsgi.application'

_DATABASE_URL = os.getenv('DATABASE_URL', '').strip()
if _DATABASE_URL:
    import dj_database_url
    DATABASES = {
        'default': dj_database_url.config(
            default=_DATABASE_URL,
            conn_max_age=600,
            ssl_require=_DATABASE_URL.startswith('postgres'),
        )
    }
else:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Use custom user model
AUTH_USER_MODEL = 'accounts.User'

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Africa/Addis_Ababa'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# ── Django REST Framework ──────────────────────────────────────────────────────
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ),
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
}

# ── JWT Settings ───────────────────────────────────────────────────────────────
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME':  timedelta(hours=12),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=30),
    'ROTATE_REFRESH_TOKENS':      False,
    'BLACKLIST_AFTER_ROTATION':   False,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

# ── CORS ───────────────────────────────────────────────────────────────────────
# In production set CORS_ALLOW_ALL_ORIGINS=False and list exact origins.
CORS_ALLOW_ALL_ORIGINS = os.getenv('CORS_ALLOW_ALL_ORIGINS', 'True').lower() in ('1', 'true', 'yes')
CORS_ALLOW_CREDENTIALS = True
# ── Restaurant settings ────────────────────────────────────────────────────────
# Base URL used for generating QR code links customers scan at their table.
RESTAURANT_BASE_URL = os.getenv('RESTAURANT_BASE_URL', 'http://192.168.1.38:5173')

CORS_ALLOWED_ORIGINS = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://192.168.246.94:5173',
    'http://192.168.33.94:5173',
    'http://172.23.126.94:5173',
    'http://10.82.114.33:5173',
    'http://192.168.161.94:5173',
    'http://192.168.1.38:5173',
    'http://192.168.137.225:5173',   # current network IP
    'https://erp-pi-nine-99.vercel.app',
]
CORS_ALLOWED_ORIGIN_REGEXES = [
    r'^https://.*\.vercel\.app$',
]
CSRF_TRUSTED_ORIGINS = [
    'https://erp-pi-nine-99.vercel.app',
    'https://*.vercel.app',
    'https://*.onrender.com',
]

# ── Email Configuration ────────────────────────────────────────────────────────
EMAIL_HOST          = os.getenv('EMAIL_HOST', 'smtp.gmail.com')
EMAIL_PORT          = int(os.getenv('EMAIL_PORT', '465'))
EMAIL_USE_SSL       = True
EMAIL_USE_TLS       = False
EMAIL_TIMEOUT       = 10
EMAIL_HOST_USER     = os.getenv('EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.getenv('EMAIL_HOST_PASSWORD', '')
EMAIL_BACKEND       = (
    'django.core.mail.backends.smtp.EmailBackend'
    if (EMAIL_HOST_USER and EMAIL_HOST_PASSWORD)
    else 'django.core.mail.backends.console.EmailBackend'
)
DEFAULT_FROM_EMAIL  = os.getenv('DEFAULT_FROM_EMAIL',  f'Bloom Addis Hotel <{EMAIL_HOST_USER or "noreply@bloomaddishotel.com"}>')
HOTEL_STAFF_EMAIL   = os.getenv('HOTEL_STAFF_EMAIL',   EMAIL_HOST_USER)

# ── Telegram Bot Configuration ────────────────────────────────────────────────
TELEGRAM_BOT_TOKEN      = os.getenv('TELEGRAM_BOT_TOKEN', '')       # From @BotFather
TELEGRAM_BOT_USERNAME   = os.getenv('TELEGRAM_BOT_USERNAME', 'Bloom_Hotell_bot')
TELEGRAM_ADMIN_CHAT_ID  = os.getenv('TELEGRAM_ADMIN_CHAT_ID', '')   # Your personal Telegram user ID
TELEGRAM_CHAT_ID        = os.getenv('TELEGRAM_CHAT_ID', '')          # Legacy group (not required)

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {
            'format': '[{levelname}] {asctime} {name}: {message}',
            'style': '{',
        },
    },
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'verbose',
        },
    },
    'loggers': {
        'hotel_backend.email_service': {
            'handlers': ['console'],
            'level': 'DEBUG',   # DEBUG so sent + failed both appear
            'propagate': False,
        },
        'django.core.mail': {
            'handlers': ['console'],
            'level': 'DEBUG',
            'propagate': False,
        },
        'hr.telegram_integration': {
            'handlers': ['console'],
            'level': 'INFO',
            'propagate': False,
        },
    },
}

# ── Stripe International Payments (Visa, Mastercard, Apple Pay, Google Pay) ──
STRIPE_SECRET_KEY     = os.getenv('STRIPE_SECRET_KEY', '').strip()
STRIPE_WEBHOOK_SECRET = os.getenv('STRIPE_WEBHOOK_SECRET', '').strip()
FRONTEND_URL          = os.getenv('FRONTEND_URL', 'https://erp-pi-nine-99.vercel.app').rstrip('/')
