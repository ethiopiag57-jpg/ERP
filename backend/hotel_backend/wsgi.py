"""
WSGI config for hotel_backend project.

It exposes the WSGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/6.0/howto/deployment/wsgi/
"""

import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')

application = get_wsgi_application()

# Auto-seed empty Render database once on boot (Render free tier starts with blank SQLite)
if os.getenv('RENDER'):
    try:
        from django.contrib.auth import get_user_model
        from django.core.management import call_command

        User = get_user_model()
        if User.objects.count() == 0:
            # Atomic lock so multiple Gunicorn workers don't race
            lock_path = '/tmp/erp_render_seed.lock'
            try:
                fd = os.open(lock_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
                os.close(fd)
                for cmd in (
                    'create_role_accounts',
                    'init_role_permissions',
                    'init_default_config',
                    'seed_rooms',
                    'seed_menu',
                    'create_demo_staff',
                ):
                    try:
                        call_command(cmd)
                    except Exception as exc:
                        print(f'[Render bootstrap] {cmd} skipped: {exc}')
            except FileExistsError:
                pass
    except Exception as exc:
        print(f'[Render bootstrap] skipped: {exc}')
