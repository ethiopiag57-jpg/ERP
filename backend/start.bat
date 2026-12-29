@echo off
title Bloom Addis Hotel - Backend
color 0A

echo.
echo  ============================================
echo    BLOOM ADDIS HOTEL - Backend Startup
echo  ============================================
echo.
echo  Starting Django server + Telegram Bot...
echo.

cd /d "%~dp0"

REM Start Telegram bot in a separate window
start "Telegram Bot" cmd /k "cd /d %~dp0 && python manage.py run_telegram_bot && pause"

REM Small delay so bot window opens first
timeout /t 2 /nobreak >nul

REM Start Django in this window
echo  [Django]  Starting on http://localhost:8000
echo  [Telegram] Bot started in separate window
echo.
python manage.py runserver 8000

pause
