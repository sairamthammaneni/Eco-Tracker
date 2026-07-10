@echo off
title EcoTrack Launcher
echo ==============================================================================
echo                     EcoTrack - Personal Carbon AI Tracker
echo ==============================================================================
echo.

:: 1. Launch Backend Server in a new console window
echo [1/2] Launching Flask REST API Backend (Port 5000)...
start "EcoTrack Backend API" cmd /k "cd backend && ..\venv\Scripts\python app.py"

:: 2. Launch Frontend Client in a new console window
echo [2/2] Launching Vite React Frontend UI (Port 3000)...
start "EcoTrack React UI" cmd /k "cd frontend && npm run dev"

echo.
echo ==============================================================================
echo SUCCESS: Both servers have been started in separate background consoles!
echo.
echo - Web UI:       http://localhost:3000
echo - Backend API:  http://localhost:5000
echo.
echo Close this window or press any key to exit the launcher.
echo (The background consoles will remain active).
echo ==============================================================================
pause > nul
