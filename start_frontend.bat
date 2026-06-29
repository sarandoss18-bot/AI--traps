@echo off
title AI-Trap Frontend Server
echo ===================================================
echo   AI-Trap: Vite + React Frontend Dashboard
echo ===================================================
echo [INFO] Resolving dependencies and starting dev server...
cd %~dp0Frontend
cmd /c npm run dev
pause
