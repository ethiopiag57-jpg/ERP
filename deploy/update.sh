#!/bin/bash
# ══════════════════════════════════════════════════════════════════════════════
# Bloom Addis Hotel — Quick Update Script
# Run this whenever you push new code to the server.
#
# Usage (from your local machine):
#   ssh root@YOUR_SERVER_IP "bash /var/www/addisbloom/repo/deploy/update.sh"
#
# Or run directly on the server:
#   sudo bash /var/www/addisbloom/repo/deploy/update.sh
# ══════════════════════════════════════════════════════════════════════════════
set -euo pipefail

REPO_DIR="/var/www/addisbloom/repo"
BACKEND_DIR="/var/www/addisbloom/backend"
FRONTEND_DIR="/var/www/addisbloom/frontend"
VENV="$VENV_DIR/bin"
VENV_DIR="/var/www/addisbloom/venv"
VENV="$VENV_DIR/bin"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Bloom Addis Hotel — Update"
echo "  $(date '+%Y-%m-%d %H:%M:%S')"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── 1. Pull latest code ────────────────────────────────────────────────────────
echo "→ Pulling latest code..."
cd "$REPO_DIR"
git pull origin main

# ── 2. Sync backend (preserve .env and media) ─────────────────────────────────
echo "→ Syncing backend files..."
rsync -a --delete "$REPO_DIR/backend/" "$BACKEND_DIR/" \
    --exclude=".env" \
    --exclude="db.sqlite3" \
    --exclude="__pycache__" \
    --exclude="*.pyc" \
    --exclude="staticfiles/" \
    --exclude="media/"

# ── 3. Install any new Python deps ────────────────────────────────────────────
echo "→ Updating Python dependencies..."
"$VENV/pip" install -r "$BACKEND_DIR/requirements.txt" -q

# ── 4. Django migrations + collectstatic ──────────────────────────────────────
echo "→ Running migrations..."
cd "$BACKEND_DIR"
export DJANGO_SETTINGS_MODULE=hotel_backend.settings_production
"$VENV/python" manage.py migrate --noinput
"$VENV/python" manage.py collectstatic --noinput --clear
chown -R www-data:www-data "$BACKEND_DIR/staticfiles"

# ── 5. Restart Gunicorn ───────────────────────────────────────────────────────
echo "→ Restarting backend service..."
systemctl restart addisbloom-backend
sleep 2
systemctl is-active --quiet addisbloom-backend \
    && echo "   ✓ Backend running" \
    || { echo "   ✗ Backend FAILED — journalctl -u addisbloom-backend -n 30"; exit 1; }

# ── 6. Rebuild frontend ───────────────────────────────────────────────────────
echo "→ Rebuilding frontend..."
cd "$REPO_DIR"
npm ci --silent
npm run build
rsync -a --delete dist/ "$FRONTEND_DIR/dist/"
chown -R www-data:www-data "$FRONTEND_DIR/dist"

# ── 7. Reload Nginx ───────────────────────────────────────────────────────────
echo "→ Reloading Nginx..."
nginx -t && systemctl reload nginx

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✓ Update complete — $(date '+%H:%M:%S')"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
systemctl status addisbloom-backend --no-pager | head -5
