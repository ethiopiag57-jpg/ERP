#!/usr/bin/env bash
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate
python manage.py create_role_accounts || true
python manage.py init_role_permissions || true
python manage.py init_default_config || true
python manage.py seed_rooms || true
python manage.py seed_menu || true
python manage.py create_demo_staff || true
