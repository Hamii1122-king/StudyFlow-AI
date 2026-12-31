@echo off
setlocal
cd /d "%~dp0"
where code >nul 2>nul
if not errorlevel 1 (
  code .
  exit /b %errorlevel%
)
if exist "%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" (
  start "" "%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" "%~dp0"
  exit /b 0
)
if exist "%ProgramFiles%\Microsoft VS Code\Code.exe" (
  start "" "%ProgramFiles%\Microsoft VS Code\Code.exe" "%~dp0"
  exit /b 0
)
echo Visual Studio Code was not found.
echo Open VS Code, choose File - Open Folder, then select this StudyFlow-Ready folder.
pause
