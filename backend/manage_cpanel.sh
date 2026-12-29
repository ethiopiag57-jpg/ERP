#!/bin/bash
# ── cPanel Django management command helper ────────────────────────────────────
# Run this script instead of manage.py on cPanel.
# It automatically activates the virtualenv and uses cPanel settings.
#
# Usage (in cPanel Terminal or SSH):
#   bash manage_cpanel.sh migrate
#   bash manage_cpanel.sh collectstatic --noinput
#   bash manage_cpanel.sh createsuperuser
#   bash manage_cpanel.sh seed_menu
#
# cPanel will set VIRTUAL_ENV automatically when you use their terminal.
# If running via SSH directly, activate the venv first:
#   source ~/virtualenv/addisbloom_backend/3.11/bin/activate

SETTINGS="hotel_backend.settings_cpanel"

# Detect the Python / virtualenv path set by cPanel
if [ -n "$VIRTUAL_ENV" ]; then
    PYTHON="$VIRTUAL_ENV/bin/python"
else
    # Fallback — typical cPanel virtualenv path
    PYTHON="$HOME/virtualenv/addisbloom_backend/3.11/bin/python"
fi

# Run from the backend directory (where manage.py lives)
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo "→ Using Python: $PYTHON"
echo "→ Settings: $SETTINGS"
echo "→ Command: $@"
echo ""

DJANGO_SETTINGS_MODULE="$SETTINGS" "$PYTHON" manage.py "$@"
