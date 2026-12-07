@echo off
setlocal
cd /d "%~dp0\..\.."
if not exist "hostinger\.env" (
  echo Missing hostinger\.env. Copy hostinger\.env.example and configure it first.
  pause
  exit /b 1
)
call npm.cmd --prefix admin run build:hostinger
if errorlevel 1 exit /b 1
call npm.cmd --prefix storefront run build:hostinger
if errorlevel 1 exit /b 1
node --env-file=hostinger\.env hostinger\server\migrate.mjs
if errorlevel 1 (
  echo Database connection or migration failed.
  pause
  exit /b 1
)
start "SUNTREE" cmd /k "node --env-file=hostinger\.env hostinger\server\main.mjs"
timeout /t 2 /nobreak >nul
start "" http://localhost:3000/admin/orders

