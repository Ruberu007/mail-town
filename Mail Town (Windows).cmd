@echo off
title Mail Town
cd /d "%~dp0"
where node >nul 2>nul || (echo Mail Town needs Node.js. Get the LTS version from https://nodejs.org, then open this file again. & start https://nodejs.org & pause & exit /b 1)
call npm install --ignore-scripts --prefer-offline --no-audit --no-fund --loglevel=error || (echo The town could not be prepared. Check your internet connection. & pause & exit /b 1)
node src\server.js --open
pause
