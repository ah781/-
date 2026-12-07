@echo off
setlocal
cd /d "%~dp0"
if not exist "hostinger\.env" (
  echo Missing hostinger\.env. Configure it before starting Suntree.
  pause
  exit /b 1
)
docker compose --env-file hostinger\.env -f hostinger\docker-compose.yml up -d --build --wait --wait-timeout 180
if errorlevel 1 (
  echo Suntree could not start. Check Docker Desktop and port 3000.
  pause
  exit /b 1
)
start "" "http://localhost:3000/admin/orders"
echo Store: http://localhost:3000/
echo Admin: http://localhost:3000/admin/orders
pause
