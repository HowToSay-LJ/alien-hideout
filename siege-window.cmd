@echo off
cd /d "%~dp0"
curl.exe -fsS --max-time 2 http://127.0.0.1:4294/siege.html >nul 2>nul
if errorlevel 1 (
  start "" /min node magnet-trial.mjs
  timeout /t 2 /nobreak >nul
)
set "browser=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%browser%" set "browser=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
start "" "%browser%" --app=http://127.0.0.1:4294/siege.html?v=95