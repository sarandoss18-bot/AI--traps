@echo off
title AI-Trap Backend Server
echo ===================================================
echo   AI-Trap: Flask + MSSQL Backend API Server
echo ===================================================
echo [INFO] Starting Flask server on http://127.0.0.1:8000 ...
cd %~dp0Backend
python app.py
pause
