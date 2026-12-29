@echo off
cd /d "%~dp0backend"
if exist "%~dp0backend\.venv\Scripts\python.exe" (
    "%~dp0backend\.venv\Scripts\python.exe" start_server.py
) else (
    python start_server.py
)
