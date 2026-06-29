@echo off
title AI-Trap Application Runner
echo ===================================================
echo   AI-Trap: Student AI Dependency Monitor
echo ===================================================
echo [INFO] Launching Backend Server in a new window...
start cmd /k "c:\AI- traps\start_backend.bat"

echo [INFO] Launching Frontend Server in a new window...
start cmd /k "c:\AI- traps\start_frontend.bat"

echo ===================================================
echo Both servers are starting up.
echo - Frontend: http://localhost:5173
echo - Backend API: http://127.0.0.1:8000
echo ===================================================
echo You can close this window now.
pause
