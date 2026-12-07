@echo off
setlocal
cd /d "%~dp0\..\.."
cd admin
call npm install
if errorlevel 1 exit /b 1
cd ..\storefront
call npm install
if errorlevel 1 exit /b 1
cd ..\hostinger
call npm install
if errorlevel 1 exit /b 1
echo تم تثبيت الحزم. انسخ .env.example إلى .env وعدل كلمات المرور.
