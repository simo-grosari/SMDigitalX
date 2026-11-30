@echo off
cd /d "%~dp0\.."
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [!] Lipseste Node.js. Instaleaza-l gratuit de pe https://nodejs.org  ^(butonul LTS^), apoi porneste din nou.
  echo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Instalez componentele gratuite ^(o singura data, ~15 MB^)...
  call npm install --no-fund --no-audit
)
exit /b 0
