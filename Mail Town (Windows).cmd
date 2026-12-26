@echo off
setlocal
title Mail Town
cd /d "%~dp0"
if not exist "src\server.js" (
  echo Please unzip the whole folder first: right-click the zip and choose Extract All.
  pause
  exit /b 1
)
set "NODE_HOME="
node -e "process.exit(parseInt(process.versions.node)<20?1:0)" >nul 2>nul && where npm >nul 2>nul && goto ready
for /f "usebackq delims=" %%p in (`powershell -NoProfile -ExecutionPolicy Bypass -File "tools\get-node.ps1"`) do set "NODE_HOME=%CD%\runtime\%%p"
if not defined NODE_HOME (
  echo.
  echo Node.js could not be prepared. Check your internet connection, then open Mail Town again.
  pause
  exit /b 1
)
set "PATH=%NODE_HOME%;%PATH%"
:ready
node tools\prepare.js || goto stopped
node src\server.js --open
:stopped
pause
