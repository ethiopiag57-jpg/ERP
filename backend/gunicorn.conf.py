# ═══════════════════════════════════════════════════════════════════════════════
# Gunicorn configuration — Bloom Addis Hotel Backend
# Usage: gunicorn -c gunicorn.conf.py hotel_backend.wsgi:application
# ═══════════════════════════════════════════════════════════════════════════════
import os

_IS_CLOUD = bool(os.getenv("RENDER") or os.getenv("PORT"))

# ── Binding ────────────────────────────────────────────────────────────────────
bind = f"0.0.0.0:{os.getenv('PORT', '8000')}" if _IS_CLOUD else "127.0.0.1:8000"

# ── Workers ────────────────────────────────────────────────────────────────────
# Safe default for 512MB cloud containers (override via WEB_CONCURRENCY env var)
workers            = int(os.getenv("WEB_CONCURRENCY", "2" if _IS_CLOUD else "3"))
worker_class       = "sync"
worker_connections = 1000
threads            = 2
timeout            = 60
graceful_timeout   = 30
keepalive          = 5

# ── Requests ───────────────────────────────────────────────────────────────────
max_requests        = 1000
max_requests_jitter = 100

# ── Logging ────────────────────────────────────────────────────────────────────
# Cloud platforms (Render) read stdout/stderr ("-"); only write to /var/log if writable
_use_file_logs = (not _IS_CLOUD) and os.getenv("GUNICORN_LOG_TO_FILE", "").lower() in ("1", "true", "yes")
accesslog  = "/var/log/gunicorn/addisbloom_access.log" if _use_file_logs else "-"
errorlog   = "/var/log/gunicorn/addisbloom_error.log"  if _use_file_logs else "-"
loglevel   = os.getenv("GUNICORN_LOG_LEVEL", "info" if _IS_CLOUD else "warning")
access_log_format = '%(h)s %(l)s %(u)s %(t)s "%(r)s" %(s)s %(b)s "%(f)s" "%(a)s" %(D)sµs'

capture_output = True
enable_stdio_inheritance = True

# ── Process naming ─────────────────────────────────────────────────────────────
proc_name = "addisbloom_backend"

# ── Daemon — always False when using systemd / containers ──────────────────────
daemon = False

# ── Server hooks ───────────────────────────────────────────────────────────────
def on_starting(server):
    """Ensure log directory exists only when file logging is enabled."""
    if _use_file_logs:
        os.makedirs("/var/log/gunicorn", exist_ok=True)

def worker_exit(server, worker):
    """Log worker exits for monitoring."""
    server.log.info("Worker %s exited (pid: %s)", worker.age, worker.pid)
