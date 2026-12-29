# Bloom Addis Hotel — Start backend + Telegram bot
# Usage: Right-click → Run with PowerShell  (or: powershell -File start.ps1)

$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $dir

Write-Host ""
Write-Host "  ============================================" -ForegroundColor Cyan
Write-Host "    BLOOM ADDIS HOTEL — Backend Startup" -ForegroundColor Cyan
Write-Host "  ============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  [1] Django   → http://localhost:8000" -ForegroundColor Green
Write-Host "  [2] Telegram → bot polling started" -ForegroundColor Yellow
Write-Host ""

# Open Telegram bot in its own coloured window
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$dir'; `$host.UI.RawUI.WindowTitle = 'Telegram Bot'; Write-Host '  Telegram Bot starting...' -ForegroundColor Yellow; python manage.py run_telegram_bot"
)

Start-Sleep -Seconds 2

# Run Django in this window
Write-Host "  Django server starting..." -ForegroundColor Green
Write-Host ""
python manage.py runserver 8000
