#!/bin/bash
# ══════════════════════════════════════════════════════════════════════════════
# Bloom Addis Hotel — Full Deployment Script
# Backend:  aurarestuarant.medicodigitals.com  (Django + Gunicorn + PostgreSQL)
# Frontend: bloomhotel.medicodigitals.com      (React SPA + Nginx)
#
# Run on a fresh Ubuntu 22.04 server as root or sudo user:
#   chmod +x deploy.sh && sudo ./deploy.sh
#
# Prerequisites:
#   1. DNS records already pointing to this server's IP
#   2. backend/.env.production filled with real secrets (copied to server)
# ══════════════════════════════════════════════════════════════════════════════
set -euo pipefail

# ── Configuration ─────────────────────────────────────────────────────────────
APP_DIR="/var/www/addisbloom"
REPO_DIR="$APP_DIR/repo"
BACKEND_DIR="$APP_DIR/backend"
FRONTEND_DIR="$APP_DIR/frontend"
VENV_DIR="$APP_DIR/venv"
LOG_DIR="/var/log/gunicorn"
NODE_VERSION="20"
PYTHON="python3"

BACKEND_DOMAIN="aurarestuarant.medicodigitals.com"
FRONTEND_DOMAIN="bloomhotel.medicodigitals.com"
CERTBOT_EMAIL="mulukencs16@gmail.com"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "   Bloom Addis Hotel — Production Deployment"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── 1. System packages ────────────────────────────────────────────────────────
echo ""
echo "→ [1/10] Installing system packages..."
apt-get update -q
apt-get install -y -q \
    python3 python3-pip python3-venv python3-dev \
    build-essential libpq-dev \
    postgresql postgresql-contrib \
    nginx certbot python3-certbot-nginx \
    curl git rsync ufw

# ── 2. Node.js via NodeSource ─────────────────────────────────────────────────
echo ""
echo "→ [2/10] Installing Node.js $NODE_VERSION..."
if ! command -v node &>/dev/null || [[ "$(node --version)" != v${NODE_VERSION}* ]]; then
    curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
    apt-get install -y -q nodejs
fi
echo "   Node $(node --version) — npm $(npm --version)"

# ── 3. Create directories ──────────────────────────────────────────────────────
echo ""
echo "→ [3/10] Creating directories..."
mkdir -p "$APP_DIR" "$BACKEND_DIR" "$FRONTEND_DIR" "$LOG_DIR"
mkdir -p "$BACKEND_DIR/logs" "$BACKEND_DIR/media" "$BACKEND_DIR/staticfiles"
chown -R www-data:www-data "$LOG_DIR"

# ── 4. Firewall ───────────────────────────────────────────────────────────────
echo ""
echo "→ [4/10] Configuring firewall..."
ufw allow OpenSSH   2>/dev/null || true
ufw allow 'Nginx Full' 2>/dev/null || true
ufw --force enable  2>/dev/null || true

# ── 5. Clone / sync repo ──────────────────────────────────────────────────────
echo ""
echo "→ [5/10] Syncing repository..."
if [ -d "$REPO_DIR/.git" ]; then
    cd "$REPO_DIR" && git pull origin main
else
    # If repo dir doesn't exist, the files should have been uploaded already.
    # If you prefer GitHub, uncomment this and set your repo URL:
    # git clone https://github.com/YOUR_USERNAME/addisbloom.git "$REPO_DIR"
    echo "   Repo already present at $REPO_DIR — skipping clone."
fi

# Sync backend & frontend from repo
rsync -a --delete "$REPO_DIR/backend/" "$BACKEND_DIR/" \
    --exclude=".env" --exclude="db.sqlite3" --exclude="__pycache__" \
    --exclude="*.pyc" --exclude="staticfiles/" --exclude="media/"

rsync -a --delete "$REPO_DIR/" "$FRONTEND_DIR/" \
    --exclude="backend" --exclude="node_modules" --exclude=".git" \
    --exclude="dist" --exclude=".env*"

# ── 6. Python virtualenv + backend deps ───────────────────────────────────────
echo ""
echo "→ [6/10] Setting up Python environment..."
$PYTHON -m venv "$VENV_DIR"
"$VENV_DIR/bin/pip" install --upgrade pip setuptools -q
"$VENV_DIR/bin/pip" install -r "$BACKEND_DIR/requirements.txt" -q

# ── 7. Django setup ───────────────────────────────────────────────────────────
echo ""
echo "→ [7/10] Running Django migrations and collectstatic..."

# Copy .env.production → .env (used by python-decouple)
if [ -f "$BACKEND_DIR/.env.production" ]; then
    cp "$BACKEND_DIR/.env.production" "$BACKEND_DIR/.env"
    echo "   .env copied from .env.production"
else
    echo "   ⚠  WARNING: $BACKEND_DIR/.env.production not found!"
    echo "   ⚠  Create it from backend/.env.production template before continuing."
    exit 1
fi

cd "$BACKEND_DIR"
export DJANGO_SETTINGS_MODULE=hotel_backend.settings_production

"$VENV_DIR/bin/python" manage.py migrate --noinput
"$VENV_DIR/bin/python" manage.py collectstatic --noinput --clear

# Seed restaurant data if management commands exist
"$VENV_DIR/bin/python" manage.py seed_menu       2>/dev/null && echo "   ✓ Menu seeded" || true
"$VENV_DIR/bin/python" manage.py set_cdn_images   2>/dev/null && echo "   ✓ CDN images set" || true

chown -R www-data:www-data "$BACKEND_DIR"
chmod -R 755 "$BACKEND_DIR/staticfiles" "$BACKEND_DIR/media"

# ── 8. Build React frontend ────────────────────────────────────────────────────
echo ""
echo "→ [8/10] Building React frontend..."
cd "$FRONTEND_DIR"
npm ci --silent

# Copy the production .env for the build
if [ -f "$REPO_DIR/.env.production" ]; then
    cp "$REPO_DIR/.env.production" .env.production
fi

npm run build

mkdir -p "$FRONTEND_DIR/dist"
chown -R www-data:www-data "$FRONTEND_DIR/dist"
echo "   ✓ Frontend built — $(du -sh "$FRONTEND_DIR/dist" | cut -f1) total"

# ── 9. systemd service ────────────────────────────────────────────────────────
echo ""
echo "→ [9/10] Installing systemd service..."
cp "$REPO_DIR/deploy/addisbloom-backend.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable addisbloom-backend
systemctl restart addisbloom-backend
sleep 2
systemctl is-active --quiet addisbloom-backend \
    && echo "   ✓ Backend service running" \
    || { echo "   ✗ Backend service FAILED — check: journalctl -u addisbloom-backend -n 30"; exit 1; }

# ── 10. Nginx + SSL ───────────────────────────────────────────────────────────
echo ""
echo "→ [10/10] Configuring Nginx and SSL..."
cp "$REPO_DIR/deploy/nginx/${BACKEND_DOMAIN}.conf"  /etc/nginx/sites-available/
cp "$REPO_DIR/deploy/nginx/${FRONTEND_DOMAIN}.conf" /etc/nginx/sites-available/

ln -sf "/etc/nginx/sites-available/${BACKEND_DOMAIN}.conf"  /etc/nginx/sites-enabled/
ln -sf "/etc/nginx/sites-available/${FRONTEND_DOMAIN}.conf" /etc/nginx/sites-enabled/

# Remove default site if it exists
rm -f /etc/nginx/sites-enabled/default

# Test config before reloading
nginx -t
systemctl reload nginx

# Obtain SSL certificates (skips if already obtained)
certbot --nginx \
    -d "$BACKEND_DOMAIN" -d "$FRONTEND_DOMAIN" \
    --non-interactive --agree-tos \
    --email "$CERTBOT_EMAIL" \
    --redirect \
    || echo "   ⚠  SSL cert already exists or domain DNS not propagated yet — re-run certbot manually"

# Ensure Nginx is reloaded with new SSL certs
nginx -t && systemctl reload nginx

# ── Create superuser prompt ───────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✓ Deployment Complete!"
echo ""
echo "  Frontend: https://$FRONTEND_DOMAIN"
echo "  Backend:  https://$BACKEND_DOMAIN"
echo "  API test: curl https://$BACKEND_DOMAIN/api/v1/rooms/"
echo ""
echo "  Create Django superuser:"
echo "    cd $BACKEND_DIR"
echo "    DJANGO_SETTINGS_MODULE=hotel_backend.settings_production \\"
echo "    $VENV_DIR/bin/python manage.py createsuperuser"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Quick service status
systemctl status addisbloom-backend --no-pager -l | head -8
