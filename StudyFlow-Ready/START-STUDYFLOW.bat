@echo off
setlocal
cd /d "%~dp0"
title StudyFlow AI - Setup
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Install Node.js 22 LTS from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
for /f "tokens=1" %%v in ('node -p "process.versions.node.split('.')[0]"') do set NODE_MAJOR=%%v
if %NODE_MAJOR% LSS 22 (
  echo StudyFlow requires Node.js 22 or newer.
  echo Your Node version is:
  node -v
  echo Install Node.js 22 LTS from https://nodejs.org/.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing project packages. This may take a few minutes...
  call npm install
  if errorlevel 1 (
    echo Package installation failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)
echo Starting StudyFlow...
call npm run dev
if errorlevel 1 (
  echo StudyFlow could not start. Try deleting node_modules and running this file again.
  pause
)
endlocal
