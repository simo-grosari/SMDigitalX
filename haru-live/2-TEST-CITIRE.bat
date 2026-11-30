@echo off
title Haru - TEST 2 (doar citire)
call "%~dp0scripts\_setup.bat" || exit /b 1
cd /d "%~dp0"
echo.
echo Scrie numele unui creator care e LIVE ACUM pe TikTok (fara @), apoi Enter:
set /p CREATOR=Creator: 
start "" http://localhost:8777/panel
node src/main.js --mode readonly %CREATOR%
pause
