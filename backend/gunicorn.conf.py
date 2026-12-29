# ═══════════════════════════════════════════════════════════════════════════════
# Gunicorn configuration — Bloom Addis Hotel Backend
# Usage: gunicorn -c gunicorn.conf.py hotel_backend.wsgi:application
# ═══════════════════════════════════════════════════════════════════════════════
import multiprocessing
import os

# ── Binding ────────────────────────────────────────────────────────────────────
bind              = "127.0.0.1:8000"

# ── Workers ────────────────────────────────────────────────────────────────────
# Formula: (2 × CPU cores) + 1  — good for I/O-bound Django apps
workers           = multiprocessing.cpu_count() * 2 + 1
worker_class      = "sync"
worker_connections = 1000
threads           = 2              # threads per worker (helps with concurrent requests)
timeout           = 60             # seconds before a worker is killed and restarted
graceful_timeout  = 30             # seconds to wait for workers to finish on reload
keepalive         = 5              # seconds to keep idle connections open

# ── Requests ───────────────────────────────────────────────────────────────────
max_requests        = 1000         # recycle workers after this many requests (prevents memory leaks)
max_requests_jitter = 100          # randomise so all workers don't restart at once

# ── Logging ────────────────────────────────────────────────────────────────────
accesslog  = "/var/log/gunicorn/addisbloom_access.log"
errorlog   = "/var/log/gunicorn/addisbloom_error.log"
loglevel   = "warning"
access_log_format = '%(h)s %(l)s %(u)s %(t)s "%(r)s" %(s)s %(b)s "%(f)s" "%(a)s" %(D)sµs'

# Forward access logs to stdout as well (picked up by systemd/journald)
capture_output = True
enable_stdio_inheritance = True

# ── Process naming ─────────────────────────────────────────────────────────────
proc_name = "addisbloom_backend"

# ── Daemon — always False when using systemd ───────────────────────────────────
daemon = False

# ── Server hooks ───────────────────────────────────────────────────────────────
def on_starting(server):
    """Ensure log directory exists before Gunicorn starts."""
    import os
    os.makedirs("/var/log/gunicorn", exist_ok=True)

def worker_exit(server, worker):
    """Log worker exits for monitoring."""
    server.log.info("Worker %s exited (pid: %s)", worker.age, worker.pid)
