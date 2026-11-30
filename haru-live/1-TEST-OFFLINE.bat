@echo off
title Haru - TEST 1 (offline)
call "%~dp0scripts\_setup.bat" || exit /b 1
cd /d "%~dp0"
start "" http://localhost:8777/panel
node src/main.js --mode offline
pause
