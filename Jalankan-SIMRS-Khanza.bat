@echo off
title RSU Madani — SIMRS Khanza Web (Server Lokal)
cd /d "%~dp0"

echo ========================================================
echo   RSU Madani — SIMRS Khanza Web (Mode Hemat RAM)
echo   Folder: %~dp0
echo ========================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js tidak ditemukan. Silakan pasang Node.js v22+ terlebih dahulu.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Menginstal dependensi proyek...
  call npm install
)

set NODE_OPTIONS=--max-old-space-size=512 --max-semi-space-size=16

echo Membuka browser ke http://localhost:3000 dalam 5 detik...
start "" cmd /c "timeout /t 5 /nobreak >nul && start http://localhost:3000"

echo Menjalankan server Next.js (tekan Ctrl+C untuk menghentikan)...
echo.
node --max-old-space-size=512 --max-semi-space-size=16 ".\node_modules\next\dist\bin\next" dev --port 3000
pause
