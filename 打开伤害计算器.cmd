@echo off
title MC Duel - Damage Calculator
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found. Install from https://nodejs.org/
  pause
  exit /b 1
)

echo Starting damage calculator (save-to-code service)...
echo The browser will open automatically. Closing this window stops the server.
echo.
node "tools\calc-server.js" --open %*
if errorlevel 1 pause
