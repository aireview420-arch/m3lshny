@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" (
  echo M3Lsh is not installed yet. Open this folder in a terminal and run: npm install
  pause
  exit /b 1
)
start "" "node_modules\electron\dist\electron.exe" .
endlocal
