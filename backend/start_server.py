import subprocess, sys, os

BASE = os.path.dirname(os.path.abspath(__file__))
venv_py = os.path.join(BASE, '.venv', 'Scripts', 'python.exe')
PY   = venv_py if os.path.exists(venv_py) else sys.executable

# Window 1 — Django server
subprocess.Popen(
    f'start "Django Server" cmd /k "{PY} manage.py runserver 8000"',
    cwd=BASE, shell=True
)

# Window 2 — Telegram bot
subprocess.Popen(
    f'start "Telegram Bot" cmd /k "{PY} manage.py run_telegram_bot"',
    cwd=BASE, shell=True
)

print("Started: Django  → http://localhost:8000")
print("Started: Telegram bot")
